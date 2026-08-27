const express = require('express');
const axios = require('axios');
const app = express();
const PORT = process.env.PORT || 5000;
const KEYCLOAK_BASE_URL = process.env.KEYCLOAK_BASE_URL || 'http://localhost:8080';
const KEYCLOAK_REALM = process.env.KEYCLOAK_REALM || 'APMC_UNION';
const KEYCLOAK_CLIENT_ID = process.env.KEYCLOAK_CLIENT_ID || 'member_registration_service';
const KEYCLOAK_CLIENT_SECRET = process.env.KEYCLOAK_CLIENT_SECRET || 'T6Cng2vC4FnlNfG5JDZPcYS8lpf6lPzr';
const KEYCLOAK_ROLE = 'APMC_Operator';

app.use(express.json());

app.get('/api/transliterate', async (req, res) => {
  const text = typeof req.query.text === 'string' ? req.query.text.trim() : '';
  if (!text) return res.json({ transliteration: '' });
  if (text.length > 120) {
    return res.status(400).json({ message: 'Name must be 120 characters or fewer.' });
  }

  try {
    const response = await axios.get('https://inputtools.google.com/request', {
      params: {
        text,
        itc: 'mr-t-i0-und',
        num: 1,
        cp: 0,
        cs: 1,
        ie: 'utf-8',
        oe: 'utf-8',
        app: 'demopage',
      },
      timeout: 10000,
    });
    const transliteration = response.data?.[1]?.[0]?.[1]?.[0];
    if (!transliteration) {
      return res.status(502).json({ message: 'Marathi transliteration was unavailable.' });
    }
    return res.json({ transliteration });
  } catch (error) {
    console.error('Marathi transliteration failed:', error.message);
    return res.status(502).json({ message: 'Marathi transliteration was unavailable.' });
  }
});

async function getKeycloakAdminToken() {
  const tokenResponse = await axios.post(
    `${KEYCLOAK_BASE_URL}/realms/${KEYCLOAK_REALM}/protocol/openid-connect/token`,
    new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: KEYCLOAK_CLIENT_ID,
      client_secret: KEYCLOAK_CLIENT_SECRET,
    }).toString(),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 10000 }
  );
  return tokenResponse.data.access_token;
}

async function deleteKeycloakUser(userId, adminToken) {
  try {
    await axios.delete(
      `${KEYCLOAK_BASE_URL}/admin/realms/${KEYCLOAK_REALM}/users/${encodeURIComponent(userId)}`,
      { headers: { Authorization: `Bearer ${adminToken}` }, timeout: 10000 }
    );
  } catch (error) {
    console.error('Could not roll back Keycloak user:', error.message);
  }
}

async function createKeycloakUser({ username, password, fullName, email }) {
  const adminToken = await getKeycloakAdminToken();
  const adminHeaders = { Authorization: `Bearer ${adminToken}` };
  const realmUrl = `${KEYCLOAK_BASE_URL}/admin/realms/${KEYCLOAK_REALM}`;
  const nameParts = (fullName || username).trim().split(/\s+/);
  const firstName = nameParts.shift();
  const lastName = nameParts.join(" ") || firstName;
  const createResponse = await axios.post(
    `${realmUrl}/users`,
    {
      username,
      enabled: true,
      firstName,
      lastName,
      email: email || undefined,
      // The Direct Access Grant used by this application cannot complete
      // browser-only required actions, so a newly created member must start
      // with a complete account.
      requiredActions: [],
      credentials: [{ type: 'password', value: password, temporary: false }],
    },
    { headers: { ...adminHeaders, 'Content-Type': 'application/json' }, timeout: 10000 }
  );

  const keycloakUserId = createResponse.headers.location?.split('/').pop();
  if (!keycloakUserId) {
    throw new Error('Keycloak did not return the newly created user ID.');
  }

  try {
    // Setting the password through the dedicated endpoint is required by some
    // Keycloak versions/configurations even when credentials were included in
    // the create-user request. `temporary: false` prevents UPDATE_PASSWORD.
    await axios.put(
      `${realmUrl}/users/${encodeURIComponent(keycloakUserId)}/reset-password`,
      { type: 'password', value: password, temporary: false },
      { headers: { ...adminHeaders, 'Content-Type': 'application/json' }, timeout: 10000 }
    );
    await axios.put(
      `${realmUrl}/users/${encodeURIComponent(keycloakUserId)}`,
      { requiredActions: [] },
      { headers: { ...adminHeaders, 'Content-Type': 'application/json' }, timeout: 10000 }
    );

    const roleResponse = await axios.get(
      `${realmUrl}/roles/${encodeURIComponent(KEYCLOAK_ROLE)}`,
      { headers: adminHeaders, timeout: 10000 }
    );
    await axios.post(
      `${realmUrl}/users/${encodeURIComponent(keycloakUserId)}/role-mappings/realm`,
      [roleResponse.data],
      { headers: { ...adminHeaders, 'Content-Type': 'application/json' }, timeout: 10000 }
    );
    return { keycloakUserId, adminToken };
  } catch (error) {
    await deleteKeycloakUser(keycloakUserId, adminToken);
    throw error;
  }
}

app.post('/api/members/register', async (req, res) => {
  let createdKeycloakUser;
  try {
    // Registration is allowed only for an authenticated APMC operator.  A
    // client-credentials token represents the service, not the operator, and
    // is rejected by the member API's role-based authorization.
    let accessToken = req.headers.authorization?.replace(/^Bearer\s+/i, '');

    if (!accessToken) {
      return res.status(401).json({
        error: 'Authentication required',
        message: 'Sign in again with an APMC_Operator account before registering a member.',
      });
    }

    if (!req.body?.username || !req.body?.password) {
      return res.status(400).json({
        error: 'Username and password are required',
        message: 'Member username and password are required to create the Keycloak account.',
      });
    }

    // Create the member's Keycloak account before saving the member record.
    // If the member API subsequently fails, the new Keycloak user is removed.
    createdKeycloakUser = await createKeycloakUser({
      username: req.body.username,
      password: req.body.password,
      fullName: req.body.memberNameEnglish,
      email: req.body.emailId,
    });

    const backendResp = await axios.post(
      'http://localhost:8081/api/v1/members/register',
      req.body,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      }
    );

    res.status(backendResp.status).send(backendResp.data);
  } catch (err) {
    if (createdKeycloakUser) {
      await deleteKeycloakUser(
        createdKeycloakUser.keycloakUserId,
        createdKeycloakUser.adminToken
      );
    }
    console.error('Proxy error stack:', err && err.stack ? err.stack : err);
    if (err.response) {
      console.error('Proxy error response status:', err.response.status);
      try {
        console.error('Proxy error response data:', JSON.stringify(err.response.data));
      } catch (e) {
        console.error('Proxy error response data (raw):', err.response.data);
      }
      console.error('Proxy error response headers:', err.response.headers);

      const { status, data } = err.response;
      if (status === 403 && err.config?.url?.includes('/admin/')) {
        return res.status(503).json({
          error: 'Keycloak administration is not configured',
          message: 'The member_registration_service service account needs realm-management permissions: manage-users and view-realm.',
        });
      }
      return res.status(status).send(data);
    }
    res.status(500).json({ error: 'Proxy internal error', detail: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Proxy server listening on http://localhost:${PORT}`);
});
