module.exports = function operatorRegistration({ http, baseUrl, createKeycloakUser, deleteKeycloakUser }) {
  const endpoint = `${baseUrl}/api/v1/operators`;
  return async (req, res) => {
    res.set("Cache-Control", "no-store");
    const authorization = req.headers.authorization;
    if (!authorization?.match(/^Bearer\s+\S+$/i)) {
      return res.status(401).json({ message: "Sign in again before registering an operator." });
    }
    const profile = Object.fromEntries(["englishName", "marathiName", "mobileNumber", "email"]
      .map((field) => [field, typeof req.body?.[field] === "string" ? req.body[field].trim() : ""]));
    profile.email = profile.email.toLowerCase();
    const username = profile.mobileNumber;
    const options = { headers: { Authorization: authorization }, timeout: 10000 };
    const password = username;
    const success = () => res.status(201).json({ username, password });
    let account;
    let stage = "validation";

    try {
      // The backend verifies the caller's Admin role and validates all fields before provisioning.
      await http.post(`${endpoint}/registration-check`, profile, options);
      stage = "account";
      account = await createKeycloakUser({ username, password, fullName: profile.englishName, email: profile.email });
      stage = "save";
      await http.post(endpoint, { profile, keycloakUserId: account.keycloakUserId }, options);
      return success();
    } catch (error) {
      const status = error.response?.status;
      if (stage === "save") {
        if (!status || status >= 500) {
          try {
            await http.get(`${endpoint}/${username}/registration`, {
              ...options, params: { keycloakUserId: account.keycloakUserId },
            });
            return success();
          } catch {
            return res.status(502).json({ message: "The save could not be confirmed. Ask an administrator to check this account before retrying." });
          }
        }
        if (!await deleteKeycloakUser(account.keycloakUserId, account.adminToken)) {
          return res.status(503).json({ message: "The record was rejected and the login could not be removed. Ask an administrator to check the account." });
        }
      }
      if (stage === "account") {
        if (error.registrationCleanupFailed) {
          return res.status(503).json({ message: "Login setup could not be completed or cleaned up. Ask an administrator to check the account." });
        }
        if (status === 409) return res.status(409).json({ message: "A login already uses this mobile number or email address." });
        return res.status(502).json({ message: "The operator login could not be created. Check the Keycloak configuration." });
      }
      if (status >= 400 && status < 500) {
        const message = {
          400: "Check the names, 10-digit mobile number and email address.",
          401: "Sign in again before registering an operator.",
          403: "Only an Admin can register operators.",
          409: "An operator already uses this mobile number or email address.",
        }[status];
        return res.status(status).json({ message: message || "The operator record was rejected." });
      }
      return res.status(503).json({ message: "The operator database is unavailable. Please try again." });
    }
  };
};
