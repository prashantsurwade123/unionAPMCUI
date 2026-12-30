const express = require('express');
const axios = require('axios');
const app = express();
const PORT = process.env.PORT || 5000;
const MEMBER_API_URL = process.env.MEMBER_API_URL || 'http://localhost:8081';
const KEYCLOAK_BASE_URL = process.env.KEYCLOAK_BASE_URL || 'http://localhost:8080';
const KEYCLOAK_REALM = process.env.KEYCLOAK_REALM || 'APMC_UNION';
const KEYCLOAK_CLIENT_ID = process.env.KEYCLOAK_CLIENT_ID || 'member_registration_service';
const KEYCLOAK_CLIENT_SECRET = process.env.KEYCLOAK_CLIENT_SECRET || 'T6Cng2vC4FnlNfG5JDZPcYS8lpf6lPzr';
const KEYCLOAK_ROLE = 'APMC_Operator';

app.use('/api/members/register', express.json({ limit: '1mb' }));
app.use('/api/v1/members', express.json({ limit: '1mb' }));
app.use(express.json());
app.post('/api/auth/token', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const { grant_type, username, password, refresh_token } = req.body || {};
  let grant;
  if (grant_type === 'password' && typeof username === 'string' && typeof password === 'string') {
    grant = { grant_type, username, password };
  } else if (grant_type === 'refresh_token' && typeof refresh_token === 'string') {
    grant = { grant_type, refresh_token };
  } else {
    return res.status(400).json({ error: 'Invalid sign-in request.' });
  }
  try {
    const result = await axios.post(`${KEYCLOAK_BASE_URL}/realms/${encodeURIComponent(KEYCLOAK_REALM)}/protocol/openid-connect/token`,
      new URLSearchParams({ ...grant, client_id: KEYCLOAK_CLIENT_ID, client_secret: KEYCLOAK_CLIENT_SECRET }).toString(),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 10000 });
    return res.json(result.data);
  } catch (err) {
    return res.status(err.response?.status || 503).json({ error: err.response?.data?.error_description || 'Sign-in is unavailable.' });
  }
});
const committeeAdminAssignment = require('./committeeAdminAssignment')({
  http: axios, baseUrl: MEMBER_API_URL,
  realmUrl: `${KEYCLOAK_BASE_URL}/admin/realms/${encodeURIComponent(KEYCLOAK_REALM)}`,
  getAdminToken: getKeycloakAdminToken, createKeycloakUser, deleteKeycloakUser,
  verifyKeycloakLogin,
});
app.post('/api/admin/committee-admins/assign', committeeAdminAssignment);
app.delete('/api/admin/committee-admins/unassign', committeeAdminAssignment);

async function verifyKeycloakLogin(username, password) {
  await axios.post(
    `${KEYCLOAK_BASE_URL}/realms/${encodeURIComponent(KEYCLOAK_REALM)}/protocol/openid-connect/token`,
    new URLSearchParams({ grant_type: 'password', username, password,
      client_id: KEYCLOAK_CLIENT_ID, client_secret: KEYCLOAK_CLIENT_SECRET }).toString(),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 10000 }
  );
}
app.post('/api/admin/operators/register', require('./operatorRegistration')({
  http: axios, baseUrl: MEMBER_API_URL, createKeycloakUser, deleteKeycloakUser,
}));
app.use('/api/admin/operators', require('./operatorAccounts')({
  http: axios, baseUrl: MEMBER_API_URL, getAdminToken: getKeycloakAdminToken, deleteKeycloakUser,
  keycloakUsersUrl: `${KEYCLOAK_BASE_URL}/admin/realms/${encodeURIComponent(KEYCLOAK_REALM)}/users`,
}));
app.use('/api/apmcs', require('./apmcs')({ http: axios, baseUrl: MEMBER_API_URL }));
app.use('/api/v1/members', require('./members')({ http: axios, baseUrl: MEMBER_API_URL }));
app.post('/api/members/register', require('./memberRegistration')({
  http: axios, baseUrl: MEMBER_API_URL, createKeycloakUser, deleteKeycloakUser,
}));
app.use('/api/v1/payment-collections', require('./paymentCollections')({ http: axios, baseUrl: MEMBER_API_URL }));
app.use('/api/admin/accounts', require('./accountRoles')({
  http: axios, baseUrl: KEYCLOAK_BASE_URL, realm: KEYCLOAK_REALM,
  clientId: KEYCLOAK_CLIENT_ID, clientSecret: KEYCLOAK_CLIENT_SECRET,
  getAdminToken: getKeycloakAdminToken,
}));
app.use('/api/admin/members', require('./memberPasswords')({
  memberApiUrl: MEMBER_API_URL,
  http: axios,
  baseUrl: KEYCLOAK_BASE_URL,
  realm: KEYCLOAK_REALM,
  clientId: KEYCLOAK_CLIENT_ID,
  clientSecret: KEYCLOAK_CLIENT_SECRET,
  getAdminToken: getKeycloakAdminToken,
}));
app.use('/api/admin/member-logins', require('./memberLoginStatus')({
  memberApiUrl: MEMBER_API_URL,
  http: axios, baseUrl: KEYCLOAK_BASE_URL, realm: KEYCLOAK_REALM,
  clientId: KEYCLOAK_CLIENT_ID, clientSecret: KEYCLOAK_CLIENT_SECRET, getAdminToken: getKeycloakAdminToken,
}));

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
    return true;
  } catch (error) {
    if (error.response?.status === 404) return true;
    console.error('Could not roll back Keycloak user:', error.response?.status || error.code || 'UNKNOWN');
    return false;
  }
}

async function createKeycloakUser({ username, password, fullName, email, grantOperator = true }) {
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

    if (!grantOperator) return { keycloakUserId, adminToken };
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
    if (!await deleteKeycloakUser(keycloakUserId, adminToken)) {
      error.registrationCleanupFailed = true;
    }
    throw error;
  }
}

app.use((error, req, res, next) => {
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Registration data is too large. Use a photo no larger than 512 KB.' });
  }
  return next(error);
});

if (process.env.SERVE_UI === 'true') {
  const root = require('node:path').resolve(__dirname, '../build');
  app.use('/api', (req, res) => res.sendStatus(404));
  app.use(express.static(root));
  app.get('/{*path}', (req, res) => res.sendFile('index.html', { root }));
}

app.listen(PORT, () => {
  console.log(`Proxy server listening on http://localhost:${PORT}`);
});
