import React, { useEffect, useRef, useState } from "react";
import { Alert, Autocomplete, Button, Chip, Paper, Stack, TextField, Typography } from "@mui/material";
import ApmcSelect from "../../components/ApmcSelect";
import { useAuth } from "../../auth/AuthContext";
import OperatorDashboard from "../OperatorDashboard";
import { collectionRequest } from "../paymentCollectionsApi";
import { retirementOption } from "../../components/RetirementStatus";

async function loginRequest(apmcId, memberId, session, options = {}) {
  const { body, ...rest } = options;
  const send = (token) => fetch(`/api/admin/member-logins/${encodeURIComponent(memberId)}?apmcId=${encodeURIComponent(apmcId)}`, {
    ...rest,
    headers: { Authorization: `Bearer ${token}`, ...(body && { "Content-Type": "application/json" }) },
    body: body && JSON.stringify(body),
  });
  let response = await send(session.current.auth?.accessToken);
  if (response.status === 401 && !options.signal?.aborted) {
    response = await send((await session.current.refreshAccessToken()).accessToken);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || typeof data?.enabled !== "boolean") {
    throw new Error(data?.message || "Could not confirm the login status.");
  }
  return data;
}

export default function MemberLoginStatusPage() {
  const { auth, refreshAccessToken } = useAuth();
  const session = useRef({ auth, refreshAccessToken });
  session.current = { auth, refreshAccessToken };
  const [apmcId, setApmcId] = useState("");
  const [member, setMember] = useState(null);
  const [members, setMembers] = useState(null);
  const [memberError, setMemberError] = useState("");
  const [memberAttempt, setMemberAttempt] = useState(0);
  const [account, setAccount] = useState(null);
  const [statusError, setStatusError] = useState("");
  const [statusAttempt, setStatusAttempt] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);
  const updating = useRef(false);
  const memberId = member?.memberId;

  const clearStatus = () => {
    setAccount(null);
    setStatusError("");
    setFeedback("");
  };

  useEffect(() => {
    if (!apmcId) return undefined;
    const controller = new AbortController();
    collectionRequest(`/members?apmcId=${encodeURIComponent(apmcId)}`, { signal: controller.signal }, session)
      .then((rows) => {
        if (!Array.isArray(rows)) throw new Error("Could not read the member list.");
        if (!controller.signal.aborted) setMembers(rows);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setMemberError(error.message);
      });
    return () => controller.abort();
  }, [apmcId, memberAttempt]);

  useEffect(() => {
    if (!memberId) return undefined;
    const controller = new AbortController();
    loginRequest(apmcId, memberId, session, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setAccount(data);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setStatusError(error.message);
      });
    return () => controller.abort();
  }, [apmcId, memberId, statusAttempt]);

  const changeStatus = async () => {
    if (!account || updating.current) return;
    updating.current = true;
    setSaving(true);
    setFeedback("");
    try {
      const updated = await loginRequest(apmcId, memberId, session, {
        method: "PUT", body: { enabled: !account.enabled, expectedEnabled: account.enabled },
      });
      setAccount(updated);
      setFeedback(updated.enabled ? "Login enabled in Keycloak." : "Login disabled in Keycloak.");
    } catch (error) {
      setAccount(null);
      setStatusError(error.message);
    } finally {
      updating.current = false;
      setSaving(false);
    }
  };

  return (
    <OperatorDashboard activeSection="खाते प्रवेश स्थिती">
      <Stack spacing={2.5} sx={{ maxWidth: 760 }}>
        <Typography component="h1" variant="h4">खाते प्रवेश स्थिती</Typography>
        <Typography color="text.secondary">Select an APMC and member to manage their Keycloak login.</Typography>
        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack spacing={2.5}>
            <ApmcSelect value={apmcId} disabled={saving} onChange={({ target }) => {
              if (String(target.value) === apmcId) return;
              setApmcId(String(target.value));
              setMember(null);
              setMembers(null);
              setMemberError("");
              clearStatus();
            }} />
            <Autocomplete options={members || []} value={member} disabled={!apmcId || saving || Boolean(memberError)}
              loading={Boolean(apmcId) && members === null && !memberError}
              onChange={(_, choice) => { setMember(choice); clearStatus(); }}
              getOptionKey={(option) => option.memberId}
              renderOption={retirementOption}
              getOptionLabel={(option) => [option.memberNameMarathi, option.memberNameEnglish].filter(Boolean).join(" / ")
                || `Member ${option.memberId}`}
              isOptionEqualToValue={(option, choice) => option.memberId === choice.memberId}
              noOptionsText="No members found for this APMC"
              renderInput={(input) => <TextField {...input} label="सभासद / Member"
                helperText={!apmcId ? "Choose an APMC first." : undefined} />} />
            {memberError && <Alert severity="error" action={<Button color="inherit" onClick={() => {
              setMemberError("");
              setMemberAttempt((previous) => previous + 1);
            }}>Retry members</Button>}>{memberError}</Alert>}
            {memberId && !account && !statusError && <Typography role="status">Checking login status…</Typography>}
            {statusError && <Alert severity="error" action={<Button color="inherit" onClick={() => {
              clearStatus();
              setStatusAttempt((previous) => previous + 1);
            }}>Reload status</Button>}>{statusError}</Alert>}
            {account && (
              <Stack spacing={1.5} sx={{ alignItems: "flex-start" }}>
                <Typography>Login account: {account.username}</Typography>
                <Chip color={account.enabled ? "success" : "default"} label={account.enabled ? "Enabled" : "Disabled"} />
                <Button variant="contained" color={account.enabled ? "error" : "success"} disabled={saving} onClick={changeStatus}>
                  {saving ? "Updating…" : account.enabled ? "Disable login" : "Enable login"}
                </Button>
              </Stack>
            )}
            {feedback && <Alert severity="success">{feedback}</Alert>}
          </Stack>
        </Paper>
      </Stack>
    </OperatorDashboard>
  );
}
