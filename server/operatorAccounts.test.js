const assert = require("node:assert/strict");
const test = require("node:test");
const express = require("express");
const operatorAccounts = require("./operatorAccounts");

const mobile = "9876501234";
const profile = { englishName: "Asha Patil", marathiName: "आशा पाटील", mobileNumber: mobile, email: "new@example.test" };
const login = { username: mobile, firstName: "Asha", lastName: "Patil", email: "old@example.test", emailVerified: true };
const record = { profile, keycloakUserId: "linked-account" };
const keycloakUsersUrl = "http://keycloak/users";

async function request(method, rejectSave = false, roles = []) {
  const events = [];
  const app = express();
  app.use(express.json());
  app.use(operatorAccounts({
    baseUrl: "http://database",
    keycloakUsersUrl,
    getAdminToken: async () => "service-token",
    deleteKeycloakUser: async (id) => { events.push(["delete login", id]); return true; },
    http: {
      post: async () => ({ data: record }),
      get: async (url) => ({
        data: url.endsWith("/composite") ? roles : url.endsWith("/role-mappings") ? {}
          : url.startsWith(keycloakUsersUrl) ? login : record,
      }),
      put: async (url, body) => {
        const isLogin = url.startsWith(keycloakUsersUrl);
        events.push([isLogin ? "update login" : "update profile", body]);
        if (!isLogin && rejectSave) throw { response: { status: 409 } };
        return { data: profile };
      },
      delete: async (_url, options) => {
        events.push(["delete profile", options.params.keycloakUserId]);
        return { data: { deleted: true } };
      },
    },
  }));
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  try {
    const path = method === "POST" ? `${mobile}/reset-password` : mobile;
    const response = await fetch(`http://127.0.0.1:${server.address().port}/${path}`, {
      method, headers: { Authorization: "Bearer admin-token", "Content-Type": "application/json" },
      body: method === "POST" ? JSON.stringify({ password: "Example!Password7" })
        : method === "PUT" ? JSON.stringify(profile) : undefined,
    });
    return { status: response.status, events };
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("restores the linked Keycloak login when the database rejects an edit", async () => {
  const { status, events } = await request("PUT", true);
  assert.equal(status, 409);
  assert.deepEqual(events, [
    ["update login", { ...login, email: profile.email, emailVerified: false }],
    ["update profile", { profile, keycloakUserId: "linked-account" }],
    ["update login", login],
  ]);
});

test("deletes the linked login before deleting the database profile", async () => {
  const { status, events } = await request("DELETE");
  assert.equal(status, 200);
  assert.deepEqual(events, [["delete login", "linked-account"], ["delete profile", "linked-account"]]);
});

test("sets the linked operator password in Keycloak and protects admin passwords", async () => {
  const { status, events } = await request("POST", false, [{ name: "APMC_Operator" }]);
  assert.equal(status, 200);
  assert.deepEqual(events, [["update login", { type: "password", value: "Example!Password7", temporary: false }]]);
  const blocked = await request("POST", false, [{ name: "APMC_Admin" }]);
  assert.equal(blocked.status, 403);
  assert.deepEqual(blocked.events, []);
});
