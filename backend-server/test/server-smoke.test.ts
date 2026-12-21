import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/server';

let server: ReturnType<typeof app.listen>;
let baseUrl: string;

before(async () => {
  server = app.listen(0);
  await new Promise<void>((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Backend did not open a TCP port');
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
});

test('TC-SERVER-001 health route reports the running demo service', async () => {
  const response = await fetch(`${baseUrl}/health`);
  const payload = await response.json() as { status: string; mode: string; database: string };

  assert.equal(response.status, 200);
  assert.equal(payload.status, 'ok');
  assert.equal(payload.mode, 'demo');
  assert.equal(payload.database, 'memory');
});

test('TC-SERVER-002 unknown routes return a not-found response', async () => {
  const response = await fetch(`${baseUrl}/not-a-route`);
  const payload = await response.json() as { success: boolean; message: string };

  assert.equal(response.status, 404);
  assert.equal(payload.success, false);
  assert.equal(payload.message, 'Route not found');
});

test('TC-SERVER-003 disallowed origins are rejected by the error handler', async () => {
  const response = await fetch(`${baseUrl}/health`, {
    headers: { Origin: 'https://untrusted.example' },
  });
  const payload = await response.json() as { success: boolean; message: string };

  assert.equal(response.status, 500);
  assert.equal(payload.success, false);
  assert.equal(payload.message, 'Internal server error');
});
