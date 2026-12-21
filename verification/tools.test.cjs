const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const fs = require('node:fs/promises');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { promisify } = require('node:util');

const exec = promisify(execFile);

async function server(t, handler) {
  const listener = http.createServer(handler);
  await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => listener.close(resolve)));
  return `http://127.0.0.1:${listener.address().port}`;
}

function run(script, env, cwd = process.cwd()) {
  return exec(process.execPath, [path.join(__dirname, script)], {
    cwd, env: { ...process.env, ...env }, timeout: 15000,
  });
}

test('TC-CI-001 frontend smoke checks JavaScript and CSS responses', async t => {
  const origin = await server(t, (req, res) => {
    if (req.url === '/') return res.end('<script src="/main.js"></script><link href="/main.css">');
    res.setHeader('Content-Type', req.url.endsWith('.js') ? 'application/javascript' : 'text/css');
    res.end('bundle');
  });
  const { stdout } = await run('smoke-frontend.cjs', { SIGMAPAY_FRONTEND_URL: origin });
  assert.match(stdout, /PASS \/main\.js/);
  assert.match(stdout, /PASS \/main\.css/);
});

test('TC-CI-002 frontend smoke fails when the index points to missing assets', async t => {
  const origin = await server(t, (req, res) => {
    if (req.url === '/') return res.end('<script src="/missing.js"></script><link href="/main.css">');
    res.statusCode = 404;
    res.end('missing');
  });
  await assert.rejects(run('smoke-frontend.cjs', { SIGMAPAY_FRONTEND_URL: origin }), /Frontend asset unavailable/);
});

async function sonarFixture(t) {
  const cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'sigmapay-sonar-'));
  t.after(() => fs.rm(cwd, { recursive: true, force: true }));
  await fs.mkdir(path.join(cwd, '.scannerwork'));
  await fs.writeFile(path.join(cwd, '.scannerwork/report-task.txt'), 'projectKey=sample-project\nceTaskId=task-123\n');
  return cwd;
}

test('TC-CI-003 Sonar report uses task analysis ID and displays failed conditions and measures', async t => {
  const cwd = await sonarFixture(t);
  const requests = [];
  const host = await server(t, (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    requests.push(url);
    res.setHeader('Content-Type', 'application/json');
    if (url.pathname === '/api/ce/task') return res.end(JSON.stringify({ task: { status: 'SUCCESS', analysisId: 'analysis-456' } }));
    if (url.pathname === '/api/qualitygates/project_status') {
      return res.end(JSON.stringify({ projectStatus: { status: 'ERROR', ignoredConditions: false, conditions: [
        { metricKey: 'new_coverage', status: 'ERROR', actualValue: '75', comparator: 'LT', errorThreshold: '80' },
      ] } }));
    }
    res.end(JSON.stringify({ component: { measures: [
      { metric: 'coverage', value: '85.3' },
      { metric: 'new_coverage', periods: [{ value: '75' }] },
      { metric: 'new_line_coverage', period: { value: '78' } },
    ] } }));
  });
  const summary = path.join(cwd, 'summary.md');
  const { stdout } = await run('sonar-report.cjs', {
    SONAR_TOKEN: 'fixture', SONAR_HOST_URL: host, SONAR_PULL_REQUEST: '20', GITHUB_STEP_SUMMARY: summary,
  }, cwd);
  assert.equal(requests[0].searchParams.get('id'), 'task-123');
  assert.equal(requests[1].searchParams.get('analysisId'), 'analysis-456');
  assert.equal(requests[2].searchParams.get('pullRequest'), '20');
  assert.match(stdout, /Quality gate: \*\*ERROR\*\*/);
  assert.match(stdout, /new_coverage \| ERROR \| 75 \| LT \| 80/);
  assert.match(stdout, /coverage \| 85\.3/);
  assert.match(stdout, /new_line_coverage \| 78/);
  assert.equal(await fs.readFile(summary, 'utf8'), await fs.readFile(path.join(cwd, 'sonar-report.md'), 'utf8'));
});

test('TC-CI-004 Sonar report fails when no analysis credential is supplied', async () => {
  await assert.rejects(run('sonar-report.cjs', { SONAR_TOKEN: '', SONAR_AUTH_TOKEN: '' }), /analysis token is required/);
});
