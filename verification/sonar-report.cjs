const fs = require('node:fs');

const metrics = [
  'coverage', 'line_coverage', 'branch_coverage', 'lines_to_cover', 'uncovered_lines',
  'conditions_to_cover', 'uncovered_conditions', 'bugs', 'vulnerabilities', 'code_smells',
  'security_hotspots', 'duplicated_lines_density', 'ncloc', 'reliability_rating',
  'security_rating', 'sqale_rating', 'new_coverage', 'new_line_coverage',
  'new_branch_coverage', 'new_lines_to_cover', 'new_uncovered_lines',
  'new_duplicated_lines', 'new_duplicated_lines_density',
];

async function main() {
  const token = process.env.SONAR_TOKEN || process.env.SONAR_AUTH_TOKEN;
  const host = process.env.SONAR_HOST_URL || 'https://sonarcloud.io';
  if (!token) throw new Error('A Sonar analysis token is required to read the report');

  const metadata = Object.fromEntries(fs.readFileSync('.scannerwork/report-task.txt', 'utf8')
    .trim().split(/\r?\n/).map(line => {
      const separator = line.indexOf('=');
      return [line.slice(0, separator), line.slice(separator + 1)];
    }));
  if (!metadata.ceTaskId || !metadata.projectKey) throw new Error('Missing scanner task metadata');

  async function get(path, params) {
    const url = new URL(path, host);
    url.search = new URLSearchParams(params);
    const response = await fetch(url, {
      headers: { Authorization: `Basic ${Buffer.from(`${token}:`).toString('base64')}` },
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error(`Sonar API ${path} returned HTTP ${response.status}`);
    return response.json();
  }

  const { task } = await get('/api/ce/task', { id: metadata.ceTaskId });
  if (task.status !== 'SUCCESS' || !task.analysisId) {
    throw new Error(`Sonar compute task ${metadata.ceTaskId} ended with status ${task.status}`);
  }
  const { projectStatus } = await get('/api/qualitygates/project_status', { analysisId: task.analysisId });
  const scope = { component: metadata.projectKey, metricKeys: metrics.join(',') };
  const pullRequest = process.env.SONAR_PULL_REQUEST || process.env.CHANGE_ID;
  if (pullRequest) scope.pullRequest = pullRequest;

  const rows = [
    '# SonarQube analysis',
    '',
    `- Project: ${metadata.projectKey}`,
    `- Analysis ID: ${task.analysisId}`,
    `- Scope: ${pullRequest ? `Pull request ${pullRequest}` : 'default branch'}`,
    `- Quality gate: **${projectStatus.status}**`,
    `- Conditions ignored by the server: ${projectStatus.ignoredConditions}`,
    '',
    '| Gate metric | Status | Actual | Comparator | Threshold |',
    '| --- | --- | --- | --- | --- |',
    ...projectStatus.conditions.map(condition => `| ${condition.metricKey} | ${condition.status} | ${condition.actualValue ?? '—'} | ${condition.comparator} | ${condition.errorThreshold} |`),
    '',
  ];
  try {
    const { component } = await get('/api/measures/component', scope);
    rows.push('| Quality and coverage metric | Value |', '| --- | ---: |');
    for (const metric of metrics) {
      const measure = component.measures.find(item => item.metric === metric);
      rows.push(`| ${metric} | ${measure?.value ?? measure?.period?.value ?? measure?.periods?.[0]?.value ?? '—'} |`);
    }
  } finally {
    const report = rows.join('\n') + '\n';
    console.log(report);
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
    fs.writeFileSync('sonar-report.md', report);
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
