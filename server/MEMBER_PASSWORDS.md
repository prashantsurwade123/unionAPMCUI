# Admin member password changes

Open **सभासद पासवर्ड बदला** in the Admin sidebar, or `/admin/member-password`.
Enter the actual Keycloak username, the new password, and confirmation. The
sample member tables are not used to identify live accounts. This page makes
a real change; no password is stored in application state after success or
written to logs by this endpoint.

Run the existing server with `npm run server` and the UI with `npm start`.
Restart the server after installing this change. The development UI proxies
`/api` requests to port 5000 using the existing package.json proxy.

The endpoint reuses the server's `KEYCLOAK_BASE_URL`, `KEYCLOAK_REALM`,
`KEYCLOAK_CLIENT_ID`, and `KEYCLOAK_CLIENT_SECRET` configuration. Keep real
secrets in server environment variables. The configured confidential client's
service account must be able to query/view users and manage user passwords
in the configured realm (realm-management roles such as query-users,
view-users and manage-users, or equivalent fine-grained permissions).

`POST /api/admin/members/reset-password` requires a bearer access token.
The server introspects that token with Keycloak and requires an active
session containing APMC_Admin in realm or client roles. Ensure the realm's
role protocol mappers include those roles in the introspection response.
Operators are rejected before any user lookup or password change.

After an exact username lookup, the server uses
`PUT /admin/realms/{realm}/users/{user-id}/reset-password` with a password
credential and `temporary: false`. This matches the application's direct
password login, which cannot complete a browser-only UPDATE_PASSWORD action.
The realm's password policy is enforced by Keycloak. Other required actions
are preserved and existing sessions are not explicitly revoked.

Reference: https://www.keycloak.org/docs-api/26.7.4/rest-api/index.html

Verification:

- `node --test server/memberPasswords.test.js` exercises the HTTP endpoint
  against an injected Keycloak mock; no real passwords are changed.
- `npm test -- --watch=false --runInBand --runTestsByPath src/pages/admin/MemberPasswordPage.test.jsx`
  verifies confirmation, authenticated requests, successful field clearing
  and error feedback.

A live end-to-end change has not been performed. Verify it with a designated
test member in your running realm before using it for actual members.
