const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const makeRouter = require('./memberPasswords');

async function request({ identity = { active: true, realm_access: { roles: ['APMC_Admin'] } }, body = { apmcId: '101', memberId: '55', password: 'new-password-value' }, token = 'caller-token', users = [{ id: 'user-1', username: 'member.one' }], policyError = false, targetRole = 'APMC_Operator' } = {}) {
  const calls = [];
  const http = {
    post: async (...args) => { calls.push(['post', ...args]); return { data: identity }; },
    get: async (url, config) => {
      calls.push(['get', url, config]);
      if (url.endsWith('/api/v1/members/55')) {
        assert.equal(config.headers.Authorization, 'Bearer caller-token');
        return { data: { username: 'member.one', apmcId: '101' } };
      }
      if (url.endsWith('/users')) return { data: users };
      if (url.endsWith('/realm/composite')) return { data: [{ name: targetRole }] };
      return { data: {} };
    },
    put: async (...args) => { calls.push(['put', ...args]); if (policyError) throw { response: { status: 400 } }; },
  };
  const app = express(); app.use(express.json());
  app.use(makeRouter({ http, baseUrl: 'https://identity.example', realm: 'APMC_UNION', clientId: 'test-client', clientSecret: 'test-secret', getAdminToken: async () => 'service-token' }));
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/reset-password`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
    return { status: response.status, data: await response.json(), calls };
  } finally { await new Promise((resolve) => server.close(resolve)); }
}
test('requires a bearer token before any Keycloak call', async () => { const r = await request({ token: null }); assert.equal(r.status, 401); assert.equal(r.calls.length, 0); });
test('rejects inactive tokens', async () => { const r = await request({ identity: { active: false } }); assert.equal(r.status, 401); assert.equal(r.calls.length, 1); });
test('rejects Operators before obtaining member data or changing passwords', async () => { const r = await request({ identity: { active: true, realm_access: { roles: ['APMC_Operator'] } } }); assert.equal(r.status, 403); assert.equal(r.calls.length, 1); });
test('rejects malformed input', async () => { const r = await request({ body: { username: 'member.one', password: {} } }); assert.equal(r.status, 400); assert.equal(r.calls.length, 1); });
test('returns not found without writing for unknown usernames', async () => { const r = await request({ users: [] }); assert.equal(r.status, 404); assert.ok(!r.calls.some(([method]) => method === 'put')); });
test('updates the exact Keycloak account with a permanent password after Admin verification', async () => {
  const r = await request(); assert.equal(r.status, 200);
  const write = r.calls.find(([method]) => method === 'put');
  assert.equal(write[1], 'https://identity.example/admin/realms/APMC_UNION/users/user-1/reset-password');
  assert.deepEqual(write[2], { type: 'password', value: 'new-password-value', temporary: false });
  assert.equal(write[3].headers.Authorization, 'Bearer service-token');
  assert.ok(!JSON.stringify(r.data).includes('new-password-value'));
});
test('surfaces password-policy rejection without success or secrets', async () => { const r = await request({ policyError: true }); assert.equal(r.status, 400); assert.match(r.data.message, /policy/); assert.ok(!JSON.stringify(r.data).includes('new-password-value')); });
test('does not reset an account from another APMC or an admin account', async () => {
  const mismatch = await request({ body: { apmcId: '202', memberId: '55', password: 'new-password-value' } });
  assert.equal(mismatch.status, 404);
  assert.ok(!mismatch.calls.some(([method]) => method === 'put'));
  const admin = await request({ targetRole: 'APMC_Admin' });
  assert.equal(admin.status, 403);
  assert.ok(!admin.calls.some(([method]) => method === 'put'));
});
