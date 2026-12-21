const assert = require('node:assert/strict');

async function main() {
  const origin = process.env.SIGMAPAY_FRONTEND_URL || 'http://127.0.0.1:3000';
  const response = await fetch(origin, { signal: AbortSignal.timeout(10000) });
  assert.equal(response.status, 200, 'Frontend did not serve its index');
  const html = await response.text();
  const assets = [...html.matchAll(/(?:src|href)="([^" ]+\.(?:js|css))"/g)]
    .map(match => match[1]);
  assert.ok(assets.some(asset => asset.endsWith('.js')), 'Missing JavaScript bundle');
  assert.ok(assets.some(asset => asset.endsWith('.css')), 'Missing CSS bundle');

  for (const asset of assets) {
    const file = await fetch(new URL(asset, origin), { signal: AbortSignal.timeout(10000) });
    assert.equal(file.status, 200, `Frontend asset unavailable: ${asset}`);
    assert.match(file.headers.get('content-type') || '', asset.endsWith('.js') ? /javascript/ : /text\/css/);
    console.log(`PASS ${asset}`);
    await file.body.cancel();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
