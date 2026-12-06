const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const membersRouter = require('./members');

async function call({ method = 'GET', path = '/', token = 'member-token', response = { status: 200, data: [{ member_id: 7 }] }, error } = {}) {
  let request;
  const http = {
    request: async (config) => {
      request = config;
      if (error) throw error;
      return response;
    },
  };
  const app = express();
  app.use(express.json());
  app.use('/', membersRouter({ http, baseUrl: 'http://members.test' }));
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  try {
    const result = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
      method,
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), 'Content-Type': 'application/json' },
      ...(method === 'PUT' ? { body: JSON.stringify({ memberNameEnglish: 'Updated name' }) } : {}),
    });
    const body = result.status === 204 ? null : await result.json();
    return { status: result.status, body, request };
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('requires a bearer token before calling the member API', async () => {
  const result = await call({ token: '' });
  assert.equal(result.status, 401);
  assert.equal(result.request, undefined);
});

test('fetches member records and forwards query parameters and caller token', async () => {
  const result = await call({ path: '/?status=active' });
  assert.equal(result.status, 200);
  assert.equal(result.request.url, 'http://members.test/api/v1/members');
  assert.equal(result.request.params.status, 'active');
  assert.equal(result.request.headers.Authorization, 'Bearer member-token');
  assert.equal(result.body[0].member_id, 7);
});

test('updates the member record by ID', async () => {
  const result = await call({ method: 'PUT', path: '/42' });
  assert.equal(result.status, 200);
  assert.equal(result.request.url, 'http://members.test/api/v1/members/42');
  assert.deepEqual(result.request.data, { memberNameEnglish: 'Updated name' });
});

test('deletes the member record by ID', async () => {
  const result = await call({ method: 'DELETE', path: '/42', response: { status: 204 } });
  assert.equal(result.status, 204);
  assert.equal(result.request.url, 'http://members.test/api/v1/members/42');
});

test('preserves upstream API errors and distinguishes connection failures', async () => {
  const forbidden = await call({ error: { response: { status: 403, data: { message: 'Not allowed' } } } });
  assert.equal(forbidden.status, 403);
  assert.deepEqual(forbidden.body, { message: 'Not allowed' });
  const failed = await call({ error: { response: { status: 500, data: { message: 'Member update failed validation', trace: 'internal stack' } } } });
  assert.equal(failed.status, 500);
  assert.deepEqual(failed.body, { message: 'Member update failed validation' });
  const unavailable = await call({ error: Object.assign(new Error('connection refused'), { code: 'ECONNREFUSED' }) });
  assert.equal(unavailable.status, 502);
  assert.deepEqual(unavailable.body, { message: 'Could not connect to the member API (ECONNREFUSED).' });
});
