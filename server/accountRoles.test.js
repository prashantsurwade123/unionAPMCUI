const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const router = require('./accountRoles');
const role = name => ({ id: name + '-id', name });
async function run({ method = 'PUT', identity = { active: true, sub: 'caller', realm_access: { roles: ['APMC_Admin'] } }, username = 'member.one', current = ['APMC_Operator'], desired = 'APMC_Admin', expected = current, missing = false, self = false, inherited = false, removalFails = false, token = true } = {}) {
  let direct = [...(inherited ? [] : current).map(role), role('unrelated-role')];
  const writes = [];
  const http = {
    post: async (url, data) => {
      if (url.endsWith('/introspect')) return { data: identity };
      writes.push(['add', data.map(r => r.name)]); direct.push(...data);
    },
    get: async (url) => {
      if (url.endsWith('/users')) return { data: missing ? [] : [{ id: self ? 'caller' : 'target', username: 'member.one', firstName: 'Member' }] };
      if (url.endsWith('/role-mappings')) return { data: { clientMappings: {} } };
      if (url.endsWith('/composite')) return { data: inherited ? [...direct, ...current.map(role)] : direct };
      if (url.includes('/roles/')) return { data: role(decodeURIComponent(url.split('/').pop())) };
      return { data: direct };
    },
    delete: async (url, options) => {
      const names = options.data.map(r => r.name); writes.push(['remove', names]);
      if (removalFails && names.includes('APMC_Operator')) throw { response: { status: 500 } };
      direct = direct.filter(r => !names.includes(r.name));
    },
  };
  const app = express(); app.use(express.json());
  app.use(router({ http, baseUrl: 'https://identity.example', realm: 'APMC_UNION', clientId: 'test', clientSecret: 'test', getAdminToken: async () => 'service-token' }));
  const server = app.listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/${method === 'GET' ? 'lookup?username=' + username : 'role'}`, {
      method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer caller-token' } : {}) },
      ...(method === 'PUT' ? { body: JSON.stringify({ username, role: desired, expectedRoles: expected }) } : {}),
    });
    return { status: response.status, body: await response.json(), writes, roles: direct.map(r => r.name) };
  } finally { await new Promise(resolve => server.close(resolve)); }
}
test('lookup returns actual account roles without changing mappings', async () => { const r = await run({ method: 'GET' }); assert.equal(r.status, 200); assert.deepEqual(r.body.roles, ['APMC_Operator']); assert.equal(r.writes.length, 0); });
test('signed-out callers cannot change roles', async () => { const r = await run({ token: false }); assert.equal(r.status, 401); assert.equal(r.writes.length, 0); });
test('expired tokens cannot change roles', async () => { const r = await run({ identity: { active: false } }); assert.equal(r.status, 401); assert.equal(r.writes.length, 0); });
test('Operators cannot promote themselves', async () => { const r = await run({ identity: { active: true, realm_access: { roles: ['APMC_Operator'] } } }); assert.equal(r.status, 403); assert.equal(r.writes.length, 0); });
test('promotes Operator to Admin preserving unrelated roles', async () => { const r = await run(); assert.equal(r.status, 200); assert.deepEqual(r.roles.sort(), ['APMC_Admin', 'unrelated-role']); });
test('demotes Admin to Operator preserving unrelated roles', async () => { const r = await run({ current: ['APMC_Admin'], desired: 'APMC_Operator' }); assert.equal(r.status, 200); assert.deepEqual(r.roles.sort(), ['APMC_Operator', 'unrelated-role']); });
test('does not permit arbitrary realm-management roles', async () => { const r = await run({ desired: 'realm-admin' }); assert.equal(r.status, 400); assert.equal(r.writes.length, 0); });
test('does not allow changing own role', async () => { const r = await run({ self: true }); assert.equal(r.status, 403); assert.equal(r.writes.length, 0); });
test('unknown account is not created', async () => { const r = await run({ missing: true }); assert.equal(r.status, 404); assert.equal(r.writes.length, 0); });
test('stale role selection must be looked up again', async () => { const r = await run({ expected: ['APMC_Admin'] }); assert.equal(r.status, 409); assert.equal(r.writes.length, 0); });
test('inherited roles cannot be silently overwritten', async () => { const r = await run({ inherited: true }); assert.equal(r.status, 409); assert.equal(r.writes.length, 0); });
test('restores added role if removing old role fails', async () => { const r = await run({ removalFails: true }); assert.equal(r.status, 502); assert.deepEqual(r.roles.sort(), ['APMC_Operator', 'unrelated-role']); });
