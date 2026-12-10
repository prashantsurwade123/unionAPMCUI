import React, { useEffect, useRef, useState } from "react";
import { Alert, Button, LinearProgress, Paper, Snackbar, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from "@mui/material";
import ApmcSelect from "../../components/ApmcSelect";
import { useAuth } from "../../auth/AuthContext";
import { authenticatedJsonRequest, collectionRequest } from "../paymentCollectionsApi";

const nameOf = (employee) => employee.memberNameMarathi || employee.memberNameEnglish || "—";

export default function CommitteeAdminAssignment() {
  const session = useRef();
  session.current = useAuth();
  const [committee, setCommittee] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!committee) return undefined;
    const request = new AbortController();
    setLoading(true);
    setError("");
    collectionRequest("/members?apmcId=" + encodeURIComponent(committee.id), { signal: request.signal }, session)
      .then((rows) => {
        if (!request.signal.aborted) {
          setEmployees(rows.filter((employee) => employee.retirementStatus !== "RETIRED"));
        }
      })
      .catch((err) => { if (!request.signal.aborted) setError(err.message); })
      .finally(() => { if (!request.signal.aborted) setLoading(false); });
    return () => request.abort();
  }, [committee, attempt]);

  async function changeRole(employee) {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setFeedback(null);
    const unassign = employee.committeeAdminAssigned;
    try {
      const result = await authenticatedJsonRequest(`/api/admin/committee-admins/${unassign ? "unassign" : "assign"}`, {
        method: unassign ? "DELETE" : "POST",
        body: JSON.stringify({ memberId: employee.memberId, apmcId: String(committee.id) }),
      }, session);
      setEmployees((rows) => rows.map((row) => row.memberId === employee.memberId
        ? { ...row, committeeAdminAssigned: result.assigned } : row));
      const loginMessage = result.accountCreated
        ? `Sign in with mobile number ${result.mobileNumber} as the username and initial password.`
        : `Sign in with ${result.username} and the existing password.${result.mobileNumber && result.mobileNumber !== result.username
          ? ` Registered mobile number: ${result.mobileNumber}.` : ""}`;
      setFeedback({ severity: "success", message: unassign
        ? `${nameOf(employee)} — भूमिका काढली.`
        : `${nameOf(employee)} — भूमिका दिली. ${loginMessage}` });
    } catch (err) { setFeedback({ severity: "error", message: err.message }); }
    finally { submitting.current = false; setBusy(false); }
  }

  return <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 } }}>
    <Stack spacing={2}>
      <Typography variant="h5" component="h1">भूमिका द्या / Assign Role</Typography>
      <Typography>बाजार समिती निवडा आणि तिच्या कर्मचाऱ्याला APMC_SPEC_Admin भूमिका द्या.</Typography>
      <ApmcSelect value={committee?.id || ""} disabled={busy} onChange={({ target }) => {
        setEmployees([]); setCommittee(target.apmc); setFeedback(null); setError(""); setLoading(Boolean(target.apmc));
      }} />
      {loading && <LinearProgress />}
      {error && <Alert severity="error" action={<Button onClick={() => setAttempt((v) => v + 1)}>पुन्हा प्रयत्न करा</Button>}>{error}</Alert>}
      {committee && !loading && !error && (employees.length ? <TableContainer><Table size="small">
        <TableHead><TableRow><TableCell>कर्मचारी क्र.</TableCell><TableCell>कर्मचाऱ्याचे नाव</TableCell><TableCell>पद</TableCell><TableCell align="right">भूमिका</TableCell></TableRow></TableHead>
        <TableBody>{employees.map((employee) => <TableRow key={employee.memberId}
          sx={employee.committeeAdminAssigned ? { bgcolor: "success.light", color: "success.contrastText",
            "& > .MuiTableCell-root": { color: "inherit" } } : undefined}>
          <TableCell>{employee.memberId}</TableCell><TableCell>{nameOf(employee)}</TableCell><TableCell>{employee.postName || "—"}</TableCell>
          <TableCell align="right"><Button disabled={busy}
            color={employee.committeeAdminAssigned ? "inherit" : "primary"} onClick={() => changeRole(employee)}>
            {employee.committeeAdminAssigned ? "भूमिका काढा / Unassign Role" : "भूमिका द्या"}
          </Button></TableCell>
        </TableRow>)}</TableBody>
      </Table></TableContainer> : <Typography>या बाजार समितीत कर्मचारी उपलब्ध नाहीत.</Typography>)}
    </Stack>
    <Snackbar open={Boolean(feedback)} autoHideDuration={6000} onClose={() => setFeedback(null)}>
      {feedback ? <Alert severity={feedback.severity} onClose={() => setFeedback(null)}>{feedback.message}</Alert> : undefined}
    </Snackbar>
  </Paper>;
}
