import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import express from 'express';
import test from 'node:test';
import { createPasswordRecoveryRateLimit } from './auth.js';

test('password recovery rate limiter blocks excess requests from one IP', async () => {
  const app = express();
  app.post('/recovery', createPasswordRecoveryRateLimit(2), (_req, res) => res.status(204).end());
  const server = createServer(app);

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const url = `http://127.0.0.1:${address.port}/recovery`;

  try {
    assert.equal((await fetch(url, { method: 'POST' })).status, 204);
    assert.equal((await fetch(url, { method: 'POST' })).status, 204);

    const limitedResponse = await fetch(url, { method: 'POST' });
    assert.equal(limitedResponse.status, 429);
    const body = await limitedResponse.json();
    assert.equal(body.code, 'RATE_LIMITED');
    assert.match(body.error, /15 minutes/);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
