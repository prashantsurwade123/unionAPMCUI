const test = require('node:test');
const assert = require('node:assert/strict');
const assignCommitteeAdmin = require('./committeeAdminAssignment');

async function assign({ authorized = true, existing = false, mainAdmin = false, deniedLink = false, grantFails = false,
  mobileNumber = '9876543210', mobileInUse = false, assigned = false, unassign = false,
  staleLink = false, loginFails = false } = {}) {
  const calls = [];
  const error = (status) => Object.assign(new Error(), { response: { status } });
  const http = {
    async get(url, config) {
      calls.push(['get', url]);
      if (url.startsWith('db/')) {
        assert.equal(config.headers.Authorization, 'Bearer caller');
        assert.equal(config.params.apmcId, 'dhadgaon');
        if (!authorized) throw error(403);
        return { data: { memberId: '42', username: existing || staleLink ? 'employee' : null, mobileNumber,
          subject: staleLink ? 'missing-id' : assigned ? 'user-id' : null } };
      }
      if (url.endsWith('/roles/APMC_SPEC_Admin')) throw error(404);
      if (url.endsWith('/roles/APMC_SPEC_ADMIN')) return { data: { id: 'role-id', name: 'APMC_SPEC_ADMIN' } };
      if (url === 'kc/users/missing-id') throw error(404);
      if (url === 'kc/users') {
        if (existing) return { data: [{ id: 'user-id', username: 'employee', enabled: true }] };
        return { data: mobileInUse ? [{ id: 'other-id', username: mobileNumber, enabled: true }] : [] };
      }
      if (url.endsWith('/role-mappings')) return { data: { clientMappings: {} } };
      if (assigned) return { data: [{ id: 'role-id', name: 'APMC_SPEC_ADMIN' }] };
      return { data: mainAdmin ? [{ name: 'APMC_Admin' }] : existing ? [{ name: 'APMC_Operator' }] : [] };
    },
    async put(url, data) { calls.push(['bind', data]); if (deniedLink) throw error(409); },
    async delete(url, config) { calls.push([url.startsWith('db/') ? 'unlink' : 'remove', config.data]); },
    async post(url, data) { calls.push(['grant', data]); if (grantFails) throw error(503); },
  };
  const handler = assignCommitteeAdmin({
    http, baseUrl: 'db', realmUrl: 'kc', getAdminToken: async () => 'service',
    createKeycloakUser: async (data) => { calls.push(['create', data]); return { keycloakUserId: 'new-id', adminToken: 'service' }; },
    verifyKeycloakLogin: async (username, password) => {
      calls.push(['verify', username, password]);
      if (loginFails) throw error(400);
    },
    deleteKeycloakUser: async (id) => { calls.push(['cleanup', id]); return true; },
  });
  const res = { statusCode: 200, set() {}, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; } };
  await handler({ method: unassign ? 'DELETE' : 'POST', headers: { authorization: 'Bearer caller' },
    body: { memberId: '42', apmcId: 'dhadgaon' } }, res);
  return { calls, res };
}

test('main admin provisions an imported employee and binds the login before granting the actual realm role', async () => {
  const { calls, res } = await assign();
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.username, '9876543210');
  assert.equal(res.body.mobileNumber, '9876543210');
  assert.equal(res.body.accountCreated, true);
  assert.equal(calls.find(([op]) => op === 'create')[1].password, '9876543210');
  assert.equal(calls.find(([op]) => op === 'create')[1].email, 'apmc-employee-42@accounts.invalid');
  assert.deepEqual(calls.find(([op]) => op === 'verify'), ['verify', '9876543210', '9876543210']);
  assert.equal(calls.find(([op]) => op === 'create')[1].grantOperator, false);
  assert.deepEqual(calls.slice(-2), [['bind', { apmcId: 'dhadgaon', username: '9876543210', subject: 'new-id' }],
    ['grant', [{ id: 'role-id', name: 'APMC_SPEC_ADMIN' }]]]);
});

test('reuses existing member login and replaces its direct operator role', async () => {
  const { calls, res } = await assign({ existing: true, mobileNumber: null });
  assert.equal(res.body.username, 'employee');
  assert.equal(res.body.accountCreated, false);
  assert.deepEqual(calls.slice(-3).map(([op]) => op), ['bind', 'remove', 'grant']);
  assert.ok(!calls.some(([op]) => ['create', 'verify'].includes(op)));
});

test('uses the primary mobile number when the previously linked Keycloak account is gone', async () => {
  const { calls, res } = await assign({ staleLink: true });
  assert.equal(res.body.username, '9876543210');
  assert.deepEqual(calls.find(([op]) => op === 'bind')[1],
    { apmcId: 'dhadgaon', username: '9876543210', subject: 'new-id', previousSubject: 'missing-id' });
});

test('cleans up the new account if Keycloak rejects the mobile credentials', async () => {
  const { calls, res } = await assign({ loginFails: true });
  assert.equal(res.statusCode, 409);
  assert.deepEqual(calls.at(-1), ['cleanup', 'new-id']);
  assert.ok(!calls.some(([op]) => ['bind', 'grant'].includes(op)));
});

test('requires a primary mobile number and blocks an unlinked account using that number', async () => {
  const missing = await assign({ mobileNumber: null });
  assert.equal(missing.res.statusCode, 400);
  const duplicate = await assign({ mobileInUse: true });
  assert.equal(duplicate.res.statusCode, 409);
  for (const { calls } of [missing, duplicate]) {
    assert.ok(!calls.some(([op]) => ['create', 'bind', 'grant'].includes(op)));
  }
});

test('takes no duplicate grant action for an existing assignment', async () => {
  const { calls, res } = await assign({ assigned: true, existing: true });
  assert.equal(res.body.assigned, true);
  assert.ok(!calls.some(([op]) => op === 'grant'));
});

test('removes the committee role and unlinks the employee without deleting the login', async () => {
  const { calls, res } = await assign({ assigned: true, existing: true, unassign: true });
  assert.deepEqual(res.body, { assigned: false });
  assert.deepEqual(calls.slice(-2), [
    ['remove', [{ id: 'role-id', name: 'APMC_SPEC_ADMIN' }]],
    ['unlink', { apmcId: 'dhadgaon', subject: 'user-id' }],
  ]);
  assert.ok(!calls.some(([op]) => ['cleanup', 'create', 'grant'].includes(op)));
});

test('an unauthorized assignment or an existing main admin gets no new access', async () => {
  const denied = await assign({ authorized: false });
  assert.equal(denied.res.statusCode, 403);
  assert.equal(denied.calls.length, 1);
  const protectedAccount = await assign({ existing: true, mainAdmin: true });
  assert.equal(protectedAccount.res.statusCode, 409);
  assert.ok(!protectedAccount.calls.some(([op]) => op === 'bind' || op === 'grant'));
});

test('cleans up rejected new links, and keeps a confirmed link retryable if Keycloak is unavailable', async () => {
  const rejected = await assign({ deniedLink: true });
  assert.equal(rejected.res.statusCode, 409);
  assert.deepEqual(rejected.calls.at(-1), ['cleanup', 'new-id']);
  const incomplete = await assign({ grantFails: true });
  assert.equal(incomplete.res.statusCode, 502);
  assert.ok(!incomplete.calls.some(([op]) => op === 'cleanup'));
});
