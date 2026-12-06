const assert = require("node:assert/strict");
const test = require("node:test");
const express = require("express");
const makeRouter = require("./memberLoginStatus");

async function request({ enabled = true, body, apmcId = "101", callerRole = "APMC_Admin", targetRole = "APMC_Operator" } = {}) {
  let state = enabled;
  const writes = [];
  const http = {
    post: async () => ({ data: { active: true, sub: "admin-id", realm_access: { roles: [callerRole] } } }),
    get: async (url, options) => {
      if (url.endsWith("/members/55")) {
        assert.equal(options.headers.Authorization, "Bearer caller");
        return { data: { username: "member.one", apmcId: "101" } };
      }
      if (url.endsWith("/users")) {
        assert.deepEqual(options.params, { username: "member.one", exact: true, max: 2 });
        return { data: [{ id: "keycloak-member", username: "member.one", enabled: state }] };
      }
      if (url.endsWith("/realm/composite")) return { data: [{ name: targetRole }] };
      if (url.endsWith("/role-mappings")) return { data: {} };
      assert.ok(url.endsWith("/users/keycloak-member"));
      return { data: { enabled: state } };
    },
    put: async (url, data, options) => {
      assert.equal(options.headers.Authorization, "Bearer service");
      writes.push({ url, data });
      state = data.enabled;
    },
  };
  const app = express();
  app.use(express.json());
  app.use(makeRouter({ http, baseUrl: "https://identity.example", realm: "APMC_UNION",
    clientId: "client", clientSecret: "secret", getAdminToken: async () => "service" }));
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/55?apmcId=${apmcId}`, {
      method: body ? "PUT" : "GET", headers: { Authorization: "Bearer caller", "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    });
    return { status: response.status, data: await response.json(), writes };
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("reads the current enabled status from Keycloak", async () => {
  const result = await request();
  assert.equal(result.status, 200);
  assert.deepEqual(result.data, { username: "member.one", enabled: true });
  assert.deepEqual(result.writes, []);
});

for (const enabled of [true, false]) {
  test(`writes and confirms a request to ${enabled ? "enable" : "disable"} the member login`, async () => {
    const result = await request({ enabled: !enabled, body: { expectedEnabled: !enabled, enabled } });
    assert.equal(result.status, 200);
    assert.equal(result.data.enabled, enabled);
    assert.deepEqual(result.writes, [{ url: "https://identity.example/admin/realms/APMC_UNION/users/keycloak-member",
      data: { enabled } }]);
  });
}

test("rejects an operator, an unrelated APMC, a protected admin account, and a stale change", async () => {
  const body = { expectedEnabled: true, enabled: false };
  for (const [overrides, status] of [
    [{ callerRole: "APMC_Operator" }, 403], [{ apmcId: "202" }, 404],
    [{ targetRole: "APMC_Admin" }, 403], [{ enabled: false }, 409],
  ]) {
    const result = await request({ ...overrides, body });
    assert.equal(result.status, status);
    assert.deepEqual(result.writes, []);
  }
});
