const roleNames = ['APMC_SPEC_Admin', 'APMC_SPEC_ADMIN'];
const options = (authorization) => ({ headers: { Authorization: authorization }, timeout: 10000 });
const reject = (status, message) => Object.assign(new Error(message), { publicStatus: status });

async function getRole(http, realmUrl, config) {
  for (const name of roleNames) {
    try {
      const { data } = await http.get(realmUrl + '/roles/' + name, config);
      if (data.composite) throw reject(409, 'The committee role must have only committee permissions.');
      return data;
    } catch (err) { if (err.response?.status !== 404) throw err; }
  }
  throw reject(503, 'The committee admin role is unavailable in Keycloak.');
}

async function operatorRolesToRemove(http, userUrl, config) {
  const mappings = userUrl + '/role-mappings';
  const { data: effective } = await http.get(mappings + '/realm/composite', config);
  const { data: direct } = await http.get(mappings + '/realm', config);
  const operators = direct.filter(({ name }) => name === 'APMC_Operator');
  if (effective.some(({ name }) => name === 'APMC_Admin') ||
      (effective.some(({ name }) => name === 'APMC_Operator') && !operators.length)) {
    throw reject(409, 'This employee has a main admin or inherited operator role.');
  }
  const { data } = await http.get(mappings, config);
  for (const client of Object.values(data.clientMappings || {})) {
    const { data: roles } = await http.get(mappings + '/clients/' + encodeURIComponent(client.id) + '/composite', config);
    if (client.client === 'realm-management' || roles.some(({ name }) => ['APMC_Admin', 'APMC_Operator'].includes(name))) {
      throw reject(409, 'This login already has privileged client permissions.');
    }
  }
  return { operators, direct };
}

module.exports = function committeeAdminAssignment({
  http, baseUrl, realmUrl, getAdminToken, createKeycloakUser, deleteKeycloakUser, verifyKeycloakLogin,
}) {
  const pending = new Set();
  return async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const auth = req.headers.authorization;
    if (!/^Bearer\s+\S+$/i.test(auth || '')) return res.status(401).json({ message: 'Please sign in again.' });
    const { memberId, apmcId } = req.body || {};
    if (!/^[1-9]\d*$/.test(String(memberId)) || typeof apmcId !== 'string' || !apmcId.trim()) {
      return res.status(400).json({ message: 'Select a committee and one of its employees.' });
    }
    const key = String(memberId);
    if (pending.has(key)) return res.status(409).json({ message: 'A role change is already in progress for this employee.' });
    pending.add(key);
    const unassign = req.method === 'DELETE';
    const target = baseUrl + '/api/v1/committee-admins/' + memberId;
    let created;
    let phase = 'employee';
    try {
      // Spring verifies the caller and the selected employee's committee before any identity operation.
      const { data: employee } = await http.get(target, { ...options(auth), params: { apmcId } });
      if (unassign && !employee.subject) return res.json({ assigned: false });
      phase = 'identity';
      const config = options('Bearer ' + await getAdminToken());
      if (unassign) {
        const mappings = realmUrl + '/users/' + encodeURIComponent(employee.subject) + '/role-mappings/realm';
        try {
          const { data: direct } = await http.get(mappings, config);
          const assignedRoles = direct.filter(({ name }) => roleNames.includes(name));
          if (assignedRoles.length) await http.delete(mappings, { ...config, data: assignedRoles });
        } catch (err) {
          if (err.response?.status !== 404) throw err;
        }
        phase = 'link';
        await http.delete(target, { ...options(auth), data: { apmcId, subject: employee.subject } });
        return res.json({ assigned: false });
      }
      const role = await getRole(http, realmUrl, config);
      let username = employee.username || employee.mobileNumber;
      const users = username
        ? (await http.get(realmUrl + '/users', { ...config, params: { username, exact: true, max: 2 } })).data
        : [];
      let subject;
      let previousSubject;
      if (users.length) {
        const user = users[0];
        if (users.length !== 1 || !employee.username || user.username?.toLowerCase() !== username.toLowerCase() ||
            !user.enabled || user.serviceAccountClientId || username.toLowerCase().startsWith('service-account-') ||
            (employee.subject && employee.subject !== user.id)) {
          throw reject(409, 'The existing login cannot be linked to this employee.');
        }
        subject = user.id;
      } else {
        if (employee.subject) {
          try {
            await http.get(realmUrl + '/users/' + encodeURIComponent(employee.subject), config);
            throw reject(409, 'The linked login has changed. Check the employee account in Keycloak.');
          } catch (err) {
            if (err.response?.status !== 404) throw err;
            previousSubject = employee.subject;
          }
        }
        if (!/^[0-9]{10}$/.test(employee.mobileNumber || '')) {
          throw reject(400, 'Enter a valid 10-digit primary mobile number in the employee record.');
        }
        username = employee.mobileNumber;
        // Keycloak requires an email for direct password login. The reserved domain cannot receive mail.
        const address = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(employee.email || '')
          ? employee.email : `apmc-employee-${employee.memberId}@accounts.invalid`;
        created = await createKeycloakUser({ username, fullName: employee.name, email: address, password: username, grantOperator: false });
        subject = created.keycloakUserId;
        try {
          await verifyKeycloakLogin(username, username);
        } catch (err) {
          if ([400, 401].includes(err.response?.status)) {
            throw reject(409, 'Keycloak did not accept the new mobile-number credentials. The role was not assigned.');
          }
          throw err;
        }
      }
      const userUrl = realmUrl + '/users/' + encodeURIComponent(subject);
      const { operators, direct } = await operatorRolesToRemove(http, userUrl, config);
      phase = 'link';
      await http.put(target, { apmcId, username, subject, ...(previousSubject && { previousSubject }) }, options(auth));
      phase = 'grant';
      const mappings = userUrl + '/role-mappings/realm';
      if (operators.length) await http.delete(mappings, { ...config, data: operators });
      if (!direct.some(({ name }) => name === role.name)) await http.post(mappings, [role], config);
      return res.json({ username, mobileNumber: employee.mobileNumber, accountCreated: Boolean(created),
        role: role.name, apmcId, assigned: true });
    } catch (err) {
      const status = err.response?.status;
      if (created && (phase === 'identity' || (phase === 'link' && status >= 400 && status < 500))) {
        if (!await deleteKeycloakUser(created.keycloakUserId, created.adminToken)) {
          return res.status(502).json({ message: 'Login setup was interrupted. Check the employee login in Keycloak.' });
        }
      }
      if (err.publicStatus) return res.status(err.publicStatus).json({ message: err.message });
      if ((phase === 'employee' || phase === 'link') && status >= 400 && status < 500) {
        return res.status(status).json({ message: 'Assignment denied. Check your access, committee and employee selection.' });
      }
      if (phase === 'identity' && [400, 409].includes(status)) {
        return res.status(status).json({ message: 'Check the login email, existing account and Keycloak password policy.' });
      }
      return res.status(502).json({ message: 'The role change could not be confirmed. Select the same employee and retry.' });
    } finally {
      pending.delete(key);
    }
  };
};
