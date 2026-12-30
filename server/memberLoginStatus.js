const express = require("express");

module.exports = function memberLoginStatus({ http, memberApiUrl = 'http://localhost:8081', baseUrl, realm, clientId, clientSecret, getAdminToken }) {
  const router = express.Router();
  const realmPath = "/realms/" + encodeURIComponent(realm);
  const usersUrl = baseUrl + "/admin" + realmPath + "/users";
  const options = (token) => ({ headers: { Authorization: `Bearer ${token}` }, timeout: 10000 });

  const memberAccount = async (req, res, next) => {
    res.set("Cache-Control", "no-store");
    const token = req.headers.authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];
    if (!token) return res.status(401).json({ message: "Please sign in again." });
    try {
      const { data: identity } = await http.post(
        baseUrl + realmPath + "/protocol/openid-connect/token/introspect",
        new URLSearchParams({ token, client_id: clientId, client_secret: clientSecret }).toString(),
        { headers: { "Content-Type": "application/x-www-form-urlencoded" }, timeout: 10000 },
      );
      if (identity.active !== true) return res.status(401).json({ message: "Please sign in again." });
      const roles = [...(identity.realm_access?.roles || []),
        ...Object.values(identity.resource_access || {}).flatMap((resource) => resource.roles || [])];
      if (!require('./mainAdmin')(roles)) return res.status(403).json({ message: "Only an APMC Admin can manage member logins." });

      const { memberId } = req.params;
      const { apmcId } = req.query;
      if (!/^[1-9][0-9]{0,18}$/.test(memberId) || typeof apmcId !== "string" || !apmcId.trim()
          || (req.method === "PUT" && (typeof req.body?.enabled !== "boolean" || typeof req.body?.expectedEnabled !== "boolean"))) {
        return res.status(400).json({ message: "Select a valid APMC and member." });
      }
      const { data: member } = await http.get(
        `${memberApiUrl}/api/v1/members/${memberId}`, options(token),
      );
      if (!member || String(member.apmcId) !== apmcId) {
        return res.status(404).json({ message: "This member was not found in the selected APMC." });
      }
      if (typeof member.username !== "string" || !member.username.trim()) {
        return res.status(404).json({ message: "This member does not have a linked login account." });
      }

      const config = options(await getAdminToken());
      const { data: accounts } = await http.get(usersUrl, {
        ...config, params: { username: member.username, exact: true, max: 2 },
      });
      const account = accounts.length === 1 && accounts[0];
      if (!account || account.username?.toLowerCase() !== member.username.toLowerCase()
          || !account.id || typeof account.enabled !== "boolean") {
        return res.status(404).json({ message: "This member does not have a linked Keycloak login." });
      }
      if (account.id === identity.sub || account.serviceAccountClientId || account.username.startsWith("service-account-")) {
        return res.status(403).json({ message: "This account cannot be managed here." });
      }
      const userUrl = usersUrl + "/" + encodeURIComponent(account.id);
      const [{ data: realmRoles }, { data: mappings }] = await Promise.all([
        http.get(userUrl + "/role-mappings/realm/composite", config),
        http.get(userUrl + "/role-mappings", config),
      ]);
      const clientRoles = Object.values(mappings.clientMappings || {}).flatMap((mapping) => mapping.mappings || []);
      if ([...realmRoles, ...clientRoles].some(({ name }) => name === "APMC_Admin")) {
        return res.status(403).json({ message: "Admin accounts cannot be managed here." });
      }
      res.locals.login = { account, userUrl, config };
      return next();
    } catch (error) {
      if (error.response?.status === 404) return res.status(404).json({ message: "The selected member or login account is no longer available." });
      return res.status(502).json({ message: "Could not verify the member login. Try again." });
    }
  };

  router.get("/:memberId", memberAccount, (req, res) => {
    const { username, enabled } = res.locals.login.account;
    return res.json({ username, enabled });
  });

  router.put("/:memberId", memberAccount, async (req, res) => {
    const { account, userUrl, config } = res.locals.login;
    const { enabled, expectedEnabled } = req.body;
    if (account.enabled !== expectedEnabled) {
      return res.status(409).json({ message: "The login status changed. Reload the current status before trying again." });
    }
    try {
      if (account.enabled !== enabled) await http.put(userUrl, { enabled }, config);
      const { data: updated } = await http.get(userUrl, config);
      if (updated.enabled !== enabled) {
        return res.status(409).json({ message: "Keycloak did not confirm the requested status. Reload the current status." });
      }
      return res.json({ username: account.username, enabled: updated.enabled });
    } catch {
      return res.status(502).json({ message: "The change could not be confirmed. Reload the current status before retrying." });
    }
  });
  return router;
};
