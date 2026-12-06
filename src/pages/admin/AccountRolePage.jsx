import React, { useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import OperatorDashboard from "../OperatorDashboard";
import { useAuth } from "../../auth/AuthContext";

export const roleLabels = { APMC_Admin: "अ‍ॅडमिन", APMC_Operator: "सभासद / ऑपरेटर" };

export default function AccountRolePage() {
  const { refreshAccessToken } = useAuth();
  const [username, setUsername] = useState("");
  const [account, setAccount] = useState(null);
  const [role, setRole] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  async function request(path, options = {}) {
    const user = await refreshAccessToken();
    const response = await fetch("/api/admin/accounts/" + path, {
      ...options, headers: { Authorization: `Bearer ${user.accessToken}`, "Content-Type": "application/json" },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "विनंती पूर्ण झाली नाही. पुन्हा प्रयत्न करा.");
    return data;
  }
  async function lookup(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setFeedback(null); setAccount(null); setRole("");
    try {
      const data = await request("lookup?username=" + encodeURIComponent(username.trim()));
      setAccount(data);
      setRole(data.roles.length === 1 ? data.roles[0] : "");
    } catch (error) { setFeedback({ severity: "error", message: error.message }); }
    finally { setBusy(false); }
  }
  async function save(event) {
    event.preventDefault();
    if (busy || !account || !role) return;
    setBusy(true); setFeedback(null);
    try {
      const data = await request("role", { method: "PUT", body: JSON.stringify({ username: account.username, role, expectedRoles: account.roles }) });
      setAccount({ ...account, roles: data.roles });
      setFeedback({ severity: "success", message: "भूमिका यशस्वीरीत्या बदलली. संबंधित वापरकर्त्याने लॉग आउट करून पुन्हा लॉगिन करावे." });
    } catch (error) {
      setFeedback({ severity: "error", message: error.message });
      setAccount(null); setRole("");
    } finally { setBusy(false); }
  }
  return <OperatorDashboard activeSection="वापरकर्ता भूमिका बदला">
    <Stack spacing={3} sx={{ maxWidth: 760 }}>
      <Box><Typography variant="h4" component="h1">वापरकर्ता भूमिका बदला</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>सभासद किंवा अ‍ॅडमिन खाते शोधा आणि त्याची भूमिका बदला.</Typography></Box>
      <Alert severity="info">अ‍ॅडमिनला प्रशासकीय सुविधा मिळतील. सभासद / ऑपरेटरला नियमित कामकाजाचे मेनू दिसतील. स्वतःची भूमिका बदलण्यासाठी दुसऱ्या अ‍ॅडमिनची मदत घ्या.</Alert>
      {feedback && <Alert severity={feedback.severity}>{feedback.message}</Alert>}
      <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 4 } }}>
        <Stack component="form" onSubmit={lookup} spacing={2}>
          <TextField name="accountUsername" label="युजरनेम" value={username} required disabled={busy} autoComplete="off" slotProps={{ htmlInput: { maxLength: 255 } }} onChange={(event) => { setUsername(event.target.value); setAccount(null); setFeedback(null); setRole(""); }} helperText="प्रत्यक्ष खात्याचे अचूक युजरनेम द्या." />
          <Button type="submit" variant="outlined" disabled={busy || !username.trim()} startIcon={busy ? <CircularProgress size={18} color="inherit" /> : null}>खाते शोधा</Button>
        </Stack>
      </Paper>
      {account && <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 4 } }}>
        <Stack component="form" onSubmit={save} spacing={3}>
          <Box><Typography variant="h6">{account.name || account.username}</Typography><Typography color="text.secondary">{account.username}</Typography></Box>
          <Box><Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>सध्याची भूमिका</Typography><Stack direction="row" gap={1} flexWrap="wrap">{account.roles.length ? account.roles.map((value) => <Chip key={value} label={roleLabels[value]} />) : <Typography>भूमिका दिलेली नाही</Typography>}</Stack></Box>
          <TextField select label="नवीन भूमिका" name="accountRole" value={role} required disabled={busy} onChange={(event) => setRole(event.target.value)}>{Object.entries(roleLabels).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}</TextField>
          <Button type="submit" variant="contained" color="secondary" disabled={busy || !role || (account.roles.length === 1 && account.roles[0] === role)} startIcon={busy ? <CircularProgress size={18} color="inherit" /> : null}>भूमिका जतन करा</Button>
        </Stack>
      </Paper>}
    </Stack>
  </OperatorDashboard>;
}
