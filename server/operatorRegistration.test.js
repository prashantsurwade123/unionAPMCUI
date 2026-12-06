const assert = require("node:assert/strict");
const test = require("node:test");
const operatorRegistration = require("./operatorRegistration");

const profile = {
  englishName: "Asha Patil", marathiName: "आशा पाटील", mobileNumber: "9876501234", email: "asha@example.test",
};
const account = { keycloakUserId: "operator-id", adminToken: "service-token" };
const rejected = (status) => Object.assign(new Error("Request rejected"), { response: { status } });

async function register({ validationError, saveError, confirmed = false } = {}) {
  const calls = [];
  const handler = operatorRegistration({
    baseUrl: "http://spring",
    http: {
      async post(url, data, options) {
        calls.push({ url, data, options });
        const error = url.endsWith("/registration-check") ? validationError : saveError;
        if (error) throw error;
      },
      async get(url, options) {
        calls.push({ url, options });
        if (!confirmed) throw rejected(404);
      },
    },
    async createKeycloakUser(details) { calls.push({ create: details }); return account; },
    async deleteKeycloakUser(...args) { calls.push({ deleted: args }); return true; },
  });
  const res = {
    set() {},
    status(status) { this.statusCode = status; return this; },
    json(data) { this.body = data; return this; },
  };
  await handler({ headers: { authorization: "Bearer admin-token" }, body: profile }, res);
  return { calls, status: res.statusCode, body: res.body };
}

test("validates authorization, provisions a login, then persists the profile without its password", async () => {
  const { calls, status, body } = await register();
  assert.equal(status, 201);
  assert.equal(calls[0].url, "http://spring/api/v1/operators/registration-check");
  assert.equal(calls[0].options.headers.Authorization, "Bearer admin-token");
  assert.equal(calls[1].create.username, profile.mobileNumber);
  assert.equal(calls[1].create.password, body.password);
  assert.equal(body.password, profile.mobileNumber);
  assert.deepEqual(calls[2].data, { profile, keycloakUserId: account.keycloakUserId });
});

test("does not provision when the backend rejects the caller", async () => {
  const { calls, status } = await register({ validationError: rejected(403) });
  assert.equal(status, 403);
  assert.equal(calls.length, 1);
});

test("removes the newly created login when the database rejects the profile", async () => {
  const { calls, status } = await register({ saveError: rejected(409) });
  assert.equal(status, 409);
  assert.deepEqual(calls[3].deleted, [account.keycloakUserId, account.adminToken]);
});

test("confirms the saved record after an ambiguous network error", async () => {
  const { calls, status } = await register({ saveError: new Error("Timed out"), confirmed: true });
  assert.equal(status, 201);
  assert.equal(calls[3].options.params.keycloakUserId, account.keycloakUserId);
});
