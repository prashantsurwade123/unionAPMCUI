# Admin account role changes

The Admin sidebar entry **वापरकर्ता भूमिका बदला** opens `/admin/account-role`.
An Admin must look up an exact real username, review the returned name/current
roles, choose Member/Operator or Admin, and save. This is a live account action,
independent of the sample tables. The UI contains no provider-specific language.

- `GET /api/admin/accounts/lookup?username=...` returns the actual account's
  effective application realm roles.
- `PUT /api/admin/accounts/role` accepts `username`, `role` and `expectedRoles`.
  Only `APMC_Admin` and `APMC_Operator` are accepted.
- The bearer token is introspected before either operation. Expired sessions
  and non-Admins are rejected server-side, independently of route guards.
- The desired realm role is added and the previous application role removed.
  Other realm roles remain unchanged. The server re-reads effective roles
  before returning success. It attempts rollback if removing the old role fails.
- A stale lookup, group/composite inheritance conflict or additional application
  client roles requires administrator review rather than silently changing
  unrelated permissions.
- Service accounts and changes to the caller's own role are blocked.
- The affected person should sign out and sign in again. Already issued access
  tokens are not revoked by this form and may retain old roles until expiry.

The existing server-side Keycloak environment configuration and service account
are reused. It needs user lookup, role read and role-mapping permissions in the
configured realm. Restart with `npm run server` after changing server files.
No client credentials or service tokens are sent to the browser.

Implementation uses Keycloak's documented realm role-mapping APIs:
https://www.keycloak.org/docs-api/26.7.4/rest-api/index.html

Validation uses injected provider mocks with `node --test server/accountRoles.test.js`.
No real member or Admin role is modified during automated testing.
