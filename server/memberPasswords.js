const express = require('express');

// Validate the caller with Keycloak; never authorize from browser-supplied roles
// or an unverified decoded JWT. Dependencies are injected for isolated tests.
module.exports = function memberPasswords({ http, memberApiUrl = 'http://localhost:8081', baseUrl, realm, clientId, clientSecret, getAdminToken }) {
  const router = express.Router();
  const realmUrl = `${baseUrl}/admin/realms/${encodeURIComponent(realm)}`;
  const options = (token) => ({ headers: { Authorization: `Bearer ${token}` }, timeout: 10000 });

  router.post('/reset-password', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const token = req.headers.authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];
    if (!token) return res.status(401).json({ message: 'Please sign in again.' });
    try {
      const { data: identity } = await http.post(
        `${baseUrl}/realms/${encodeURIComponent(realm)}/protocol/openid-connect/token/introspect`,
        new URLSearchParams({ token, client_id: clientId, client_secret: clientSecret }).toString(),
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 10000 },
      );
      if (identity.active !== true) return res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
      const roles = [...(identity.realm_access?.roles || []), ...Object.values(identity.resource_access || {}).flatMap((resource) => resource.roles || [])];
      if (!require('./mainAdmin')(roles)) return res.status(403).json({ message: 'Only an APMC Admin can change member passwords.' });

      const { apmcId, memberId, password } = req.body || {};
      if (typeof apmcId !== 'string' || !apmcId.trim() || apmcId.length > 255 ||
          typeof memberId !== 'string' || !/^[1-9][0-9]{0,18}$/.test(memberId) ||
          typeof password !== 'string' || !password.trim() || password.length > 1024) {
        return res.status(400).json({ message: 'Select an APMC and member, then enter a new password (up to 1024 characters).' });
      }
      const { data: member } = await http.get(`${memberApiUrl}/api/v1/members/${memberId}`, options(token));
      if (!member || String(member.apmcId) !== apmcId) {
        return res.status(404).json({ message: 'This member was not found in the selected APMC.' });
      }
      const username = member.username?.trim();
      if (!username) return res.status(404).json({ message: 'This member does not have a linked login account.' });

      const adminToken = await getAdminToken();
      const config = options(adminToken);
      const { data: users } = await http.get(`${realmUrl}/users`, {
        ...config, params: { username, exact: true, max: 2 },
      });
      const user = users.length === 1 && users[0];
      if (!user?.id || user.username?.toLowerCase() !== username.toLowerCase()) {
        return res.status(404).json({ message: 'This member does not have a linked Keycloak login.' });
      }
      if (user.id === identity.sub || user.serviceAccountClientId || user.username.startsWith('service-account-')) {
        return res.status(403).json({ message: 'This account cannot be managed here.' });
      }
      const userUrl = `${realmUrl}/users/${encodeURIComponent(user.id)}`;
      const [{ data: realmRoles }, { data: memberships }] = await Promise.all([
        http.get(userUrl + '/role-mappings/realm/composite', config),
        http.get(userUrl + '/role-mappings', config),
      ]);
      const targetRoles = [...realmRoles, ...Object.values(memberships.clientMappings || {}).flatMap((mapping) => mapping.mappings || [])];
      if (targetRoles.some((role) => role.name === 'APMC_Admin')) {
        return res.status(403).json({ message: 'This facility is for member accounts, not Admin accounts.' });
      }
      await http.put(userUrl + '/reset-password', {
        type: 'password', value: password, temporary: false,
      }, config);
      // No password, tokens, request bodies or upstream Axios errors are logged.
      return res.json({ message: `Password updated successfully for ${user.username}.` });
    } catch (error) {
      const status = error.response?.status;
      if (status === 404) return res.status(404).json({ message: 'The selected member or login account is no longer available.' });
      if (status === 400) return res.status(400).json({ message: 'This password does not meet the account password policy. Please choose a different password.' });
      if (status === 403 || status === 401) return res.status(503).json({ message: 'The password service is unavailable. Please contact your system administrator.' });
      return res.status(502).json({ message: 'Could not update the password. Please try again.' });
    }
  });
  return router;
};
