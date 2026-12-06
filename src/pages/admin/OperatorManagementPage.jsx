import React, { useEffect, useRef, useState } from "react";
import {
  Alert, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle,
  Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from "@mui/material";
import { useAuth } from "../../auth/AuthContext";
import { authenticatedJsonRequest } from "../paymentCollectionsApi";

const endpoint = "/api/admin/operators";
const fields = [
  { name: "englishName", label: "नाव (इंग्रजी)", maxLength: 120 },
  { name: "marathiName", label: "नाव (मराठी)", maxLength: 120 },
  { name: "mobileNumber", label: "मोबाईल क्रमांक", type: "tel", inputMode: "numeric", pattern: "[0-9]{10}", maxLength: 10 },
  { name: "email", label: "ईमेल", type: "email", maxLength: 255 },
];

export default function OperatorManagementPage() {
  const auth = useAuth();
  const session = useRef(auth);
  session.current = auth;
  const [rows, setRows] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [dialog, setDialog] = useState(null);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const deleting = dialog?.mode === "delete";
  const resetting = dialog?.mode === "password";

  useEffect(() => {
    const controller = new AbortController();
    authenticatedJsonRequest(endpoint, { signal: controller.signal }, session)
      .then((accounts) => {
        if (!Array.isArray(accounts)) throw new Error("ऑपरेटर यादी मिळाली नाही.");
        if (!controller.signal.aborted) setRows(accounts);
      })
      .catch((failure) => { if (!controller.signal.aborted) setLoadError(failure.message); });
    return () => controller.abort();
  }, [attempt]);

  function open(mode, operator) {
    setError("");
    setNotice("");
    setDialog({ mode, operator });
  }

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    const form = Object.fromEntries(new FormData(event.currentTarget));
    if (resetting && form.password !== form.confirmPassword) {
      setError("दोन्ही पासवर्ड सारखे असणे आवश्यक आहे.");
      return;
    }
    const body = deleting ? undefined : JSON.stringify(resetting ? { password: form.password } : form);
    pending.current = true;
    setSaving(true);
    setError("");
    try {
      const operatorUrl = `${endpoint}/${encodeURIComponent(dialog.operator.mobileNumber)}`;
      await authenticatedJsonRequest(resetting ? operatorUrl + "/reset-password" : operatorUrl, {
        method: resetting ? "POST" : deleting ? "DELETE" : "PUT", body,
      }, session);
      setDialog(null);
      if (!resetting) {
        setRows(null);
        setAttempt((previous) => previous + 1);
      }
      setNotice(resetting ? "ऑपरेटरचा पासवर्ड बदलला." : deleting ? "ऑपरेटर खाते हटवले." : "ऑपरेटर माहिती अद्ययावत केली.");
    } catch (failure) {
      setError(failure.message);
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return (
    <Stack spacing={3}>
      <Typography component="h1" variant="h4">वापरकर्ता व्यवस्थापन</Typography>
      {notice && <Alert severity="success" onClose={() => setNotice("")}>{notice}</Alert>}
      {loadError ? (
        <Alert severity="error" action={<Button color="inherit" onClick={() => {
          setLoadError("");
          setAttempt((previous) => previous + 1);
        }}>पुन्हा प्रयत्न करा</Button>}>{loadError}</Alert>
      ) : rows === null ? <CircularProgress size={24} aria-label="ऑपरेटर यादी लोड होत आहे" />
        : rows.length === 0 ? <Alert severity="info">ऑपरेटर नोंदी सापडल्या नाहीत.</Alert> : (
          <TableContainer component={Paper} variant="outlined">
            <Table size="small" sx={{ minWidth: 650 }} aria-label="ऑपरेटर यादी">
              <TableHead><TableRow>
                {fields.map(({ name, label }) => <TableCell key={name} scope="col">{label}</TableCell>)}
                <TableCell scope="col" align="right">कृती</TableCell>
                <TableCell scope="col">पासवर्ड</TableCell>
              </TableRow></TableHead>
              <TableBody>{rows.map((operator) => (
                <TableRow key={operator.mobileNumber} hover>
                  {fields.map(({ name }) => <TableCell key={name}>{operator[name]}</TableCell>)}
                  <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                    <Button size="small" onClick={() => open("edit", operator)}>Edit</Button>
                    <Button size="small" color="error" onClick={() => open("delete", operator)}>हटवा</Button>
                  </TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>
                    <Button size="small" onClick={() => open("password", operator)}>पासवर्ड बदला</Button>
                  </TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
          </TableContainer>
        )}
      <Dialog open={Boolean(dialog)} onClose={() => !saving && setDialog(null)}
        aria-labelledby="operator-dialog-title" fullWidth maxWidth="sm">
        {dialog && (
          <Stack component="form" onSubmit={submit}>
            <DialogTitle id="operator-dialog-title">
              {resetting ? "ऑपरेटरचा पासवर्ड बदला" : deleting ? "ऑपरेटर खाते हटवायचे?" : "ऑपरेटर माहिती संपादित करा"}
            </DialogTitle>
            <DialogContent>
              {deleting ? (
                <DialogContentText>
                  {dialog.operator.englishName} ({dialog.operator.mobileNumber}) यांची नोंद आणि Keycloak लॉगिन कायमचे हटवले जाईल.
                </DialogContentText>
              ) : resetting ? (
                <Stack spacing={2} sx={{ pt: 1 }}>
                  <DialogContentText>{dialog.operator.englishName} ({dialog.operator.mobileNumber})</DialogContentText>
                  <TextField name="password" label="नवीन पासवर्ड" type="password" autoComplete="new-password"
                    required disabled={saving} slotProps={{ htmlInput: { maxLength: 1024 } }} />
                  <TextField name="confirmPassword" label="नवीन पासवर्ड पुन्हा द्या" type="password" autoComplete="new-password"
                    required disabled={saving} slotProps={{ htmlInput: { maxLength: 1024 } }} />
                </Stack>
              ) : (
                <Stack spacing={2} sx={{ pt: 1 }}>
                  {fields.map(({ name, label, type, ...htmlInput }) => (
                    <TextField key={name} name={name} label={label} type={type} defaultValue={dialog.operator[name]}
                      required disabled={saving} slotProps={{ htmlInput }} />
                  ))}
                </Stack>
              )}
              {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDialog(null)} disabled={saving}>रद्द करा</Button>
              <Button type="submit" variant="contained" color={deleting ? "error" : "primary"} disabled={saving}>
                {resetting ? "पासवर्ड जतन करा" : deleting ? "खाते हटवा" : "बदल जतन करा"}
              </Button>
            </DialogActions>
          </Stack>
        )}
      </Dialog>
    </Stack>
  );
}
