const express = require("express");

module.exports = function operatorAccounts({ http, baseUrl, keycloakUsersUrl, getAdminToken, deleteKeycloakUser }) {
  const router = express.Router();
  const endpoint = `${baseUrl}/api/v1/operators`;
  const busy = new Set();
  const options = (authorization) => ({ headers: { Authorization: authorization }, timeout: 10000 });

  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (!req.headers.authorization?.match(/^Bearer\s+\S+$/i)) {
      return res.status(401).json({ message: "Please sign in again." });
    }
    next();
  });

  function databaseError(res, error) {
    const status = error.response?.status;
    if (status >= 400 && status < 500) {
      return res.status(status).json({ message: error.response.data?.message || "The operator request was rejected." });
    }
    return res.status(502).json({ message: "The operator database is unavailable. Refresh and try again." });
  }

  router.get("/", async (req, res) => {
    try {
      const { data } = await http.get(endpoint, options(req.headers.authorization));
      return res.json(data);
    } catch (error) {
      return databaseError(res, error);
    }
  });

  function withAccount(change) {
    return async (req, res) => {
      const { mobileNumber } = req.params;
      if (!/^\d{10}$/.test(mobileNumber)) return res.status(400).json({ message: "Invalid operator mobile number." });
      if (busy.has(mobileNumber)) return res.status(409).json({ message: "This operator is already being updated." });
      busy.add(mobileNumber);
      try {
        await change(req, res, `${endpoint}/${mobileNumber}`, options(req.headers.authorization));
      } finally {
        busy.delete(mobileNumber);
      }
    };
  }

  router.put("/:mobileNumber", withAccount(async (req, res, url, databaseOptions) => {
    const profile = Object.fromEntries(["englishName", "marathiName", "mobileNumber", "email"]
      .map((field) => [field, typeof req.body?.[field] === "string" ? req.body[field].trim() : ""]));
    profile.email = profile.email.toLowerCase();
    let account;
    try {
      ({ data: account } = await http.post(`${url}/edit-check`, profile, databaseOptions));
    } catch (error) {
      return databaseError(res, error);
    }

    const loginUrl = `${keycloakUsersUrl}/${encodeURIComponent(account.keycloakUserId)}`;
    let keycloakOptions;
    let previous;
    try {
      keycloakOptions = options(`Bearer ${await getAdminToken()}`);
      const { data: login } = await http.get(loginUrl, keycloakOptions);
      previous = { username: login.username, firstName: login.firstName, lastName: login.lastName,
        email: login.email, emailVerified: login.emailVerified };
      const [firstName, ...rest] = profile.englishName.split(/\s+/);
      await http.put(loginUrl, {
        username: profile.mobileNumber, firstName, lastName: rest.join(" ") || firstName, email: profile.email,
        emailVerified: login.email === profile.email && login.emailVerified,
      }, keycloakOptions);
    } catch (error) {
      if (error.response?.status === 409) {
        return res.status(409).json({ message: "Another login already uses this mobile number or email address." });
      }
      return res.status(502).json({ message: "The Keycloak update could not be confirmed. Check the login before retrying." });
    }

    try {
      const { data } = await http.put(url, { profile, keycloakUserId: account.keycloakUserId }, databaseOptions);
      return res.json(data);
    } catch (error) {
      const status = error.response?.status;
      if (!status || status >= 500) {
        try {
          const { data } = await http.get(`${endpoint}/${profile.mobileNumber}`, databaseOptions);
          if (data.keycloakUserId === account.keycloakUserId
              && Object.entries(profile).every(([key, value]) => data.profile[key] === value)) {
            return res.json(data.profile);
          }
        } catch {
          // The database may still be processing the update.
        }
        return res.status(502).json({ message: "The profile update could not be confirmed. Refresh and check the account before retrying." });
      }
      try {
        await http.put(loginUrl, previous, keycloakOptions);
      } catch {
        return res.status(502).json({ message: "The profile was rejected and the previous login details could not be restored." });
      }
      return databaseError(res, error);
    }
  }));

  router.delete("/:mobileNumber", withAccount(async (_req, res, url, databaseOptions) => {
    let account;
    try {
      ({ data: account } = await http.get(url, databaseOptions));
    } catch (error) {
      return databaseError(res, error);
    }
    try {
      if (!await deleteKeycloakUser(account.keycloakUserId, await getAdminToken())) {
        return res.status(502).json({ message: "The operator login could not be deleted. Try again." });
      }
    } catch {
      return res.status(502).json({ message: "Keycloak is unavailable. Try again." });
    }
    try {
      const { data } = await http.delete(url, { ...databaseOptions, params: { keycloakUserId: account.keycloakUserId } });
      return res.json(data);
    } catch (error) {
      if (error.response?.status === 404) return res.json({ deleted: true });
      return res.status(502).json({ message: "The login was removed. Refresh the list and retry deletion if the profile still appears." });
    }
  }));

  router.post("/:mobileNumber/reset-password", withAccount(async (req, res, url, databaseOptions) => {
    const { password } = req.body || {};
    if (typeof password !== "string" || !password.trim() || password.length > 1024) {
      return res.status(400).json({ message: "Enter a new password of up to 1024 characters." });
    }
    let account;
    try {
      ({ data: account } = await http.get(url, databaseOptions));
    } catch (error) {
      return databaseError(res, error);
    }
    const loginUrl = `${keycloakUsersUrl}/${encodeURIComponent(account.keycloakUserId)}`;
    try {
      const config = options(`Bearer ${await getAdminToken()}`);
      const [{ data: realmRoles }, { data: mappings }] = await Promise.all([
        http.get(loginUrl + "/role-mappings/realm/composite", config),
        http.get(loginUrl + "/role-mappings", config),
      ]);
      const clientRoles = await Promise.all(Object.values(mappings.clientMappings || {}).map(({ id }) =>
        http.get(`${loginUrl}/role-mappings/clients/${encodeURIComponent(id)}/composite`, config)));
      const roles = [...realmRoles, ...clientRoles.flatMap(({ data }) => data)];
      if (roles.some(({ name }) => name === "APMC_Admin")) {
        return res.status(403).json({ message: "Admin passwords cannot be changed from the operator register." });
      }
      await http.put(loginUrl + "/reset-password", { type: "password", value: password, temporary: false }, config);
      return res.json({ updated: true });
    } catch (error) {
      const status = error.response?.status;
      if (status === 404) return res.status(404).json({ message: "The linked Keycloak login was not found." });
      if (status === 400) {
        return res.status(400).json({ message: "The password does not meet the Keycloak password policy." });
      }
      return res.status(502).json({ message: "The password update could not be confirmed. Try again." });
    }
  }));

  return router;
};
