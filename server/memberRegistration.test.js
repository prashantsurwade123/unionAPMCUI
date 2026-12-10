const assert = require("node:assert/strict");
const test = require("node:test");
const memberRegistration = require("./memberRegistration");

async function register({ preflightError, saveError, committee = false } = {}) {
  const requests = [];
  const created = [];
  const deleted = [];
  const handler = memberRegistration({
    http: { post: async (url, data, options) => {
      requests.push({ url, data, options });
      if (url.endsWith("/registration-check") && preflightError) throw preflightError;
      if (url.endsWith("/register") && saveError) throw saveError;
      return { status: 201, headers: { "x-committee-registration": String(committee) }, data: { memberId: 42 } };
    } },
    createKeycloakUser: async (details) => {
      created.push(details);
      return { keycloakUserId: "test-account", adminToken: "test-admin-token" };
    },
    deleteKeycloakUser: async (...args) => { deleted.push(args); return true; },
  });
  const res = {
    set() {}, status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; }, send(body) { this.body = body; },
  };
  await handler({
    headers: { authorization: "Bearer test-operator" },
    body: { username: "9890012345", password: "test-password", profilePhoto: "data:image/png;base64,TEST" },
  }, res);
  return { res, requests, created, deleted };
}

test("validates before provisioning and forwards the complete profile without the login password", async () => {
  const result = await register();
  assert.equal(result.res.statusCode, 201);
  assert.deepEqual(result.res.body, { memberId: 42 });
  assert.equal(result.created[0].password, "test-password");
  assert.ok(result.requests[0].url.endsWith("/registration-check"));
  assert.ok(result.requests[1].url.endsWith("/register"));
  for (const request of result.requests) {
    assert.equal(request.options.headers.Authorization, "Bearer test-operator");
    assert.equal(request.data.password, undefined);
    assert.equal(request.data.profilePhoto, "data:image/png;base64,TEST");
  }
});

test("does not provision a login if member validation fails", async () => {
  const result = await register({ preflightError: { response: { status: 409, data: { message: "Username already exists" } } } });
  assert.equal(result.res.statusCode, 409);
  assert.equal(result.created.length, 0);
});

test("employees registered by a committee admin receive an ordinary login", async () => {
  const result = await register({ committee: true });
  assert.equal(result.res.statusCode, 201);
  assert.equal(result.created[0].grantOperator, false);
});

test("cleans up a rejected save but preserves the account when commit status is unknown", async () => {
  const rejected = await register({ saveError: { response: { status: 400, data: { message: "Invalid profile" } } } });
  assert.equal(rejected.res.statusCode, 400);
  assert.equal(rejected.deleted.length, 1);

  const timedOut = await register({ saveError: { code: "ETIMEDOUT" } });
  assert.equal(timedOut.res.statusCode, 502);
  assert.equal(timedOut.deleted.length, 0);
});
