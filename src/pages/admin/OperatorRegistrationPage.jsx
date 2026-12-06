import React, { useEffect, useRef, useState } from "react";
import { Alert, Box, Button, Paper, Stack, TextField, Typography } from "@mui/material";
import { useAuth } from "../../auth/AuthContext";
import { authenticatedJsonRequest } from "../paymentCollectionsApi";

const fields = [
  { name: "mobileNumber", label: "मोबाईल क्रमांक / Mobile number", type: "tel", inputMode: "numeric", pattern: "[0-9]{10}", maxLength: 10 },
  { name: "email", label: "ईमेल / Email address", type: "email", maxLength: 255 },
];

export default function OperatorRegistrationPage() {
  const auth = useAuth();
  const session = useRef(auth);
  session.current = auth;
  const submitting = useRef(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [credentials, setCredentials] = useState(null);
  const [englishName, setEnglishName] = useState("");
  const [marathiName, setMarathiName] = useState("");
  const [manualMarathi, setManualMarathi] = useState(false);
  const [nameError, setNameError] = useState(false);

  useEffect(() => {
    const name = englishName.trim();
    if (!name || manualMarathi) return undefined;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/transliterate?text=${encodeURIComponent(name)}`, { signal: controller.signal });
        if (!response.ok) throw new Error();
        const { transliteration } = await response.json();
        if (!transliteration) throw new Error();
        if (!controller.signal.aborted) setMarathiName(transliteration);
      } catch {
        if (!controller.signal.aborted) setNameError(true);
      }
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [englishName, manualMarathi]);

  const submit = async (event) => {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setError("");
    setCredentials(null);
    submitting.current = true;
    setSaving(true);
    try {
      const account = await authenticatedJsonRequest("/api/admin/operators/register", {
        method: "POST", body: JSON.stringify(data),
      }, session);
      setCredentials(account);
      form.reset();
      setEnglishName("");
      setMarathiName("");
      setManualMarathi(false);
      setNameError(false);
    } catch (failure) {
      setError(failure.message);
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  };

  return (
    <Stack spacing={3} sx={{ maxWidth: 840 }}>
      <Typography component="h1" variant="h4">ऑपरेटर नोंदणी / Operator registration</Typography>
      <Paper component="form" variant="outlined" onSubmit={submit} sx={{ p: { xs: 2, sm: 3 } }}>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2.5 }}>
          <TextField name="englishName" label="नाव (इंग्रजी) / Name in English" value={englishName}
            onChange={(event) => {
              setEnglishName(event.target.value);
              setMarathiName("");
              setManualMarathi(false);
              setNameError(false);
            }} required disabled={saving} slotProps={{ htmlInput: { maxLength: 120 } }} />
          <TextField name="marathiName" label="नाव (मराठी) / Name in Marathi" value={marathiName}
            onChange={(event) => {
              setManualMarathi(true);
              setMarathiName(event.target.value);
              setNameError(false);
            }} required disabled={saving} slotProps={{ htmlInput: { maxLength: 120 } }}
            helperText={nameError ? "Could not fill the Marathi name. Enter it manually." : undefined} />
          {fields.map(({ name, label, type, ...htmlInput }) => (
            <TextField key={name} name={name} label={label} type={type} required disabled={saving}
              slotProps={{ htmlInput }} />
          ))}
        </Box>
        <Button type="submit" variant="contained" disabled={saving} sx={{ mt: 3 }}>
          {saving ? "Registering…" : "नोंदणी करा / Register operator"}
        </Button>
      </Paper>
      {error && <Alert severity="error">{error}</Alert>}
      {credentials && <Alert severity="success" onClose={() => setCredentials(null)}>
        <Typography sx={{ fontWeight: 700 }}>Operator registered</Typography>
        <Typography variant="body2">Username <strong>{credentials.username}</strong></Typography>
        <Typography variant="body2">Initial password <Box component="code" sx={{ overflowWrap: "anywhere" }}>{credentials.password}</Box></Typography>
        <Typography variant="body2">Copy these credentials now and share them securely with the operator.</Typography>
      </Alert>}
    </Stack>
  );
}
