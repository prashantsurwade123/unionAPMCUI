module.exports = function memberRegistration({ http, baseUrl = "http://localhost:8081", createKeycloakUser, deleteKeycloakUser }) {
  const backendUrl = baseUrl + "/api/v1/members";
  return async (req, res) => {
    res.set("Cache-Control", "no-store");
    const authorization = req.headers.authorization;
    if (!authorization?.match(/^Bearer\s+\S+$/i)) {
      return res.status(401).json({ message: "Sign in again before registering a member." });
    }
    const { username, password, ...profile } = req.body ?? {};
    if (typeof username !== "string" || !username.trim() || typeof password !== "string" || !password) {
      return res.status(400).json({ message: "Member username and password are required." });
    }

    const member = { ...profile, username: username.trim() };
    const options = { headers: { Authorization: authorization }, timeout: 30000 };
    let account;
    let stage = "validation";
    try {
      const check = await http.post(backendUrl + "/registration-check", member, options);
      stage = "account";
      account = await createKeycloakUser({
        username: member.username, password, fullName: member.memberNameEnglish, email: member.emailId,
        grantOperator: check.headers?.["x-committee-registration"] !== "true",
      });
      stage = "save";
      const response = await http.post(backendUrl + "/register", member, options);
      return res.status(response.status).send(response.data);
    } catch (error) {
      const status = error.response?.status;
      console.error("Member registration failed:", stage, status || error.code || "UNKNOWN");

      if (stage === "save" && (!status || status >= 500)) {
        return res.status(502).json({
          message: "The save could not be confirmed. Check the member register before trying again.",
        });
      }
      const cleanupFailed = account && !await deleteKeycloakUser(account.keycloakUserId, account.adminToken);
      if (cleanupFailed || error.registrationCleanupFailed) {
        return res.status(503).json({
          message: "Registration was interrupted and the login account could not be cleaned up. Contact the administrator before retrying.",
        });
      }
      if (stage === "account") {
        if (status === 409) {
          return res.status(409).json({ message: "A login already uses this mobile number or email address." });
        }
        if (status === 400) {
          return res.status(400).json({ message: "Keycloak rejected the member account details. Check the email and the realm password policy." });
        }
        return res.status(503).json({ message: "The member login could not be created. Check the Keycloak service account configuration." });
      }
      if (status >= 400 && status < 500) {
        const data = error.response.data;
        return res.status(status).json({
          message: data?.message || "The member record was rejected. Check the registration details.",
          validationErrors: data?.validationErrors,
        });
      }
      return res.status(503).json({ message: "The member database is unavailable. Please try again." });
    }
  };
};
