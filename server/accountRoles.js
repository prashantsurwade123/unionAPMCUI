const express = require('express');
const APPLICATION_ROLES = ['APMC_Admin', 'APMC_Operator'];
const appRoles = (roles) => roles.filter((role) => APPLICATION_ROLES.includes(role.name)).map((role) => role.name).sort();

module.exports = function accountRoles({ http, baseUrl, realm, clientId, clientSecret, getAdminToken }) {
  const router = express.Router();
  const realmUrl = `${baseUrl}/admin/realms/${encodeURIComponent(realm)}`;
  const config = (token) => ({ headers: { Authorization: `Bearer ${token}` }, timeout: 10000 });
  router.use(async (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const token = req.headers.authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];
    if (!token) return res.status(401).json({ message: 'Please sign in again.' });
    try {
      const { data } = await http.post(`${baseUrl}/realms/${encodeURIComponent(realm)}/protocol/openid-connect/token/introspect`,
        new URLSearchParams({ token, client_id: clientId, client_secret: clientSecret }).toString(),
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 10000 });
      if (data.active !== true) return res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
      const roles = [...(data.realm_access?.roles || []), ...Object.values(data.resource_access || {}).flatMap((resource) => resource.roles || [])];
      if (!require('./mainAdmin')(roles)) return res.status(403).json({ message: 'Only an Admin can manage account roles.' });
      req.adminIdentity = data;
      next();
    } catch {
      res.status(503).json({ message: 'Account verification is unavailable. Please try again.' });
    }
  });

  async function lookup(username) {
    const token = await getAdminToken();
    const options = config(token);
    const { data: users } = await http.get(`${realmUrl}/users`, { ...options, params: { username: username.trim(), exact: true, max: 2 } });
    const user = users.length === 1 && users[0];
    if (!user || user.username?.toLowerCase() !== username.trim().toLowerCase()) return null;
    if (user.serviceAccountClientId || user.username.startsWith('service-account-')) throw Object.assign(new Error('Service accounts cannot be managed here.'), { publicStatus: 403 });
    const url = `${realmUrl}/users/${encodeURIComponent(user.id)}/role-mappings/realm`;
    const { data: direct } = await http.get(url, options);
    const { data: effective } = await http.get(`${url}/composite`, options);
    // The UI's role extraction includes client roles too. Do not silently leave
    // conflicting client-level permissions when switching a realm-level role.
    const { data: mappings } = await http.get(`${realmUrl}/users/${encodeURIComponent(user.id)}/role-mappings`, options);
    for (const mapping of Object.values(mappings.clientMappings || {})) {
      const { data: roles } = await http.get(`${realmUrl}/users/${encodeURIComponent(user.id)}/role-mappings/clients/${encodeURIComponent(mapping.id)}/composite`, options);
      if (appRoles(roles).length) throw Object.assign(new Error('This account has additional application permissions. Contact your system administrator before changing its role.'), { publicStatus: 409 });
    }
    return { user, options, direct, effective, url };
  }
  const validUsername = (username) => typeof username === 'string' && username.trim() && username.length <= 255;
  const summary = ({ user, effective }) => ({ username: user.username, name: [user.firstName, user.lastName].filter(Boolean).join(' '), roles: appRoles(effective) });
  function fail(res, error) {
    if (error.publicStatus) return res.status(error.publicStatus).json({ message: error.message });
    if ([401, 403].includes(error.response?.status)) return res.status(503).json({ message: 'The account service does not have permission to manage roles. Please contact your system administrator.' });
    return res.status(502).json({ message: 'Could not complete the role request. Please look up the account again before retrying.' });
  }
  router.get('/lookup', async (req, res) => {
    if (!validUsername(req.query.username)) return res.status(400).json({ message: 'Enter an exact account username.' });
    try {
      const account = await lookup(req.query.username);
      if (!account) return res.status(404).json({ message: 'No account was found with that username.' });
      res.json(summary(account));
    } catch (error) { fail(res, error); }
  });
  router.put('/role', async (req, res) => {
    const { username, role, expectedRoles } = req.body || {};
    if (!validUsername(username) || !APPLICATION_ROLES.includes(role) || !Array.isArray(expectedRoles) || expectedRoles.some((value) => !APPLICATION_ROLES.includes(value))) return res.status(400).json({ message: 'Choose an account and a valid role.' });
    try {
      const account = await lookup(username);
      if (!account) return res.status(404).json({ message: 'No account was found with that username.' });
      if (account.user.id === req.adminIdentity.sub || account.user.username.toLowerCase() === req.adminIdentity.preferred_username?.toLowerCase()) return res.status(403).json({ message: 'You cannot change your own role. Ask another Admin to make this change.' });
      if (JSON.stringify([...new Set(expectedRoles)].sort()) !== JSON.stringify(appRoles(account.effective))) return res.status(409).json({ message: 'The account role has changed. Look up the account again.' });
      const unwanted = APPLICATION_ROLES.find((name) => name !== role);
      if (account.effective.some((r) => r.name === unwanted) && !account.direct.some((r) => r.name === unwanted)) return res.status(409).json({ message: 'This role comes from a group or inherited permissions. Contact your system administrator to change it.' });
      const { data: desired } = await http.get(`${realmUrl}/roles/${encodeURIComponent(role)}`, account.options);
      const added = !account.direct.some((r) => r.name === role);
      const removals = account.direct.filter((r) => r.name === unwanted);
      if (added) await http.post(account.url, [desired], account.options);
      try {
        if (removals.length) await http.delete(account.url, { ...account.options, data: removals });
      } catch (error) {
        // Restore the original mapping if removing the previous role fails.
        if (added) {
          try { await http.delete(account.url, { ...account.options, data: [desired] }); }
          catch { return res.status(502).json({ message: 'The change could not be completed or fully restored. Ask your system administrator to check this account before retrying.' }); }
        }
        throw error;
      }
      const { data: finalRoles } = await http.get(`${account.url}/composite`, account.options);
      if (JSON.stringify(appRoles(finalRoles)) !== JSON.stringify([role])) return res.status(409).json({ message: 'The account has inherited or concurrent role changes. Look up the account again and contact your system administrator.' });
      res.json({ message: 'Account role updated successfully. The user should sign out and sign in again.', username: account.user.username, roles: appRoles(finalRoles) });
    } catch (error) { fail(res, error); }
  });
  return router;
};
