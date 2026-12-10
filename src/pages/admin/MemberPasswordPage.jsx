import React, { useEffect, useRef, useState } from "react";
import { Alert, Autocomplete, Box, Button, CircularProgress, Paper, Stack, TextField, Typography } from "@mui/material";
import ApmcSelect from "../../components/ApmcSelect";
import OperatorDashboard from "../OperatorDashboard";
import { useAuth } from "../../auth/AuthContext";
import { collectionRequest } from "../paymentCollectionsApi";
import { retirementOption } from "../../components/RetirementStatus";

export default function MemberPasswordPage() {
  const { auth, refreshAccessToken } = useAuth();
  const session = useRef({ auth, refreshAccessToken });
  session.current = { auth, refreshAccessToken };
  const [apmcId, setApmcId] = useState("");
  const [members, setMembers] = useState(null);
  const [member, setMember] = useState(null);
  const [memberError, setMemberError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const submitting = useRef(false);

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
  }, [apmcId, attempt]);

  const clearPassword = () => {
    setPassword("");
    setConfirm("");
    setFeedback(null);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (submitting.current || !apmcId || !member?.memberId || !password.trim() || !confirm) return;
    setFeedback(null);
    if (password !== confirm) {
      setFeedback({ severity: "error", message: "दोन्ही पासवर्ड जुळत नाहीत." });
      return;
    }
    submitting.current = true;
    setBusy(true);
    try {
      const user = await refreshAccessToken();
      const response = await fetch("/api/admin/members/reset-password", {
        method: "POST",
        headers: { Authorization: `Bearer ${user.accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ apmcId, memberId: member.memberId, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "पासवर्ड बदलता आला नाही. पुन्हा प्रयत्न करा.");
      setFeedback({ severity: "success", message: data.message });
      setPassword("");
      setConfirm("");
    } catch (error) {
      setFeedback({ severity: "error", message: error.message || "सेवेशी संपर्क होऊ शकला नाही. पुन्हा प्रयत्न करा." });
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };
  return <OperatorDashboard activeSection="सभासद पासवर्ड बदला">
    <Stack spacing={3} sx={{ maxWidth: 760 }}>
      <Box><Typography component="h1" variant="h4">सभासद पासवर्ड बदला</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>बाजार समिती आणि सभासद निवडा, नंतर नवीन पासवर्ड द्या.</Typography></Box>
      <Alert severity="info">पासवर्ड बदलल्यानंतर सभासदाने पुढील लॉगिनसाठी नवीन पासवर्ड वापरावा.</Alert>
      <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 4 } }}>
        <Box component="form" onSubmit={submit}>
          <Stack spacing={3}>
            {feedback && <Alert severity={feedback.severity}>{feedback.message}</Alert>}
            <ApmcSelect value={apmcId} disabled={busy} onChange={({ target }) => {
              if (String(target.value) === apmcId) return;
              setApmcId(String(target.value));
              setMembers(null);
              setMember(null);
              setMemberError("");
              clearPassword();
            }} />
            <Autocomplete
              options={members || []} value={member}
              disabled={!apmcId || busy || Boolean(memberError)} loading={Boolean(apmcId) && members === null && !memberError}
              onChange={(_, option) => { setMember(option); clearPassword(); }}
              getOptionKey={(option) => option.memberId}
              renderOption={retirementOption}
              getOptionLabel={(option) => [option.memberNameMarathi, option.memberNameEnglish].filter(Boolean).join(" / ")
                || `Member ${option.memberId}`}
              isOptionEqualToValue={(option, choice) => option.memberId === choice.memberId}
              noOptionsText="या बाजार समितीसाठी सभासद सापडले नाहीत."
              renderInput={(input) => <TextField {...input} label="सभासद / Member"
                helperText={!apmcId ? "प्रथम बाजार समिती निवडा." : undefined} />} />
            {memberError && <Alert severity="error" action={<Button color="inherit" onClick={() => {
              setMemberError("");
              setAttempt((previous) => previous + 1);
            }}>पुन्हा प्रयत्न करा</Button>}>{memberError}</Alert>}
            <TextField label="नवीन पासवर्ड" name="newPassword" type="password" required fullWidth autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} disabled={busy} slotProps={{ htmlInput: { maxLength: 1024 } }} helperText="खात्यासाठी ठरवलेले पासवर्ड नियम लागू होतील." />
            <TextField label="नवीन पासवर्ड पुन्हा द्या" name="confirmPassword" type="password" required fullWidth autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} disabled={busy} slotProps={{ htmlInput: { maxLength: 1024 } }} />
            <Button type="submit" variant="contained" color="secondary" disabled={busy || !member || !password.trim() || !confirm} startIcon={busy ? <CircularProgress size={18} color="inherit" /> : null}>{busy ? "पासवर्ड बदलत आहे…" : "पासवर्ड बदला"}</Button>
          </Stack>
        </Box>
      </Paper>
    </Stack>
  </OperatorDashboard>;
}
