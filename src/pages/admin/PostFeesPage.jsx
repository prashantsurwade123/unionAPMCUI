import React, { useEffect, useRef, useState } from "react";
import {
  Alert, Box, Button, InputAdornment, LinearProgress, Paper, Stack, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from "@mui/material";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import { useAuth } from "../../auth/AuthContext";
import { collectionRequest } from "../paymentCollectionsApi";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
});
const validFee = (value) => /^\d+$/.test(value) && Number(value) <= 2147483647;
const postName = (row) => row.marathiName || row.englishName || `पद #${row.postId}`;

export default function PostFeesPage() {
  const auth = useAuth();
  const session = useRef(auth);
  session.current = auth;
  const [posts, setPosts] = useState(null);
  const [draft, setDraft] = useState({});
  const [search, setSearch] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    collectionRequest("/post-fees", { signal: controller.signal }, session)
      .then((rows) => {
        if (!Array.isArray(rows)) throw new Error("Could not load the fee list.");
        if (!controller.signal.aborted) setPosts(rows);
      })
      .catch((err) => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [attempt]);

  const rows = posts || [];
  const changes = rows.filter((row) => Object.hasOwn(draft, row.postId));
  const invalid = changes.some((row) => !validFee(draft[row.postId]));
  const query = search.trim().toLocaleLowerCase();
  const visible = rows.filter((row) =>
    [postName(row), row.englishName].some((name) => name?.toLocaleLowerCase().includes(query)));

  function edit(row, value) {
    setSuccess("");
    setDraft((old) => {
      const next = { ...old, [row.postId]: value };
      if ((value === "" && row.monthlyFee == null) || (validFee(value) && Number(value) === row.monthlyFee)) {
        delete next[row.postId];
      }
      return next;
    });
  }

  async function save() {
    if (submitting.current || !changes.length || invalid) return;
    submitting.current = true;
    setSaving(true);
    setError("");
    try {
      const payload = changes.map((row) => ({
        postId: row.postId, previousFee: row.monthlyFee, monthlyFee: Number(draft[row.postId]),
      }));
      const updated = await collectionRequest("/post-fees", { method: "PUT", body: JSON.stringify(payload) }, session);
      if (!Array.isArray(updated)) throw new Error("Reload to confirm the saved fees.");
      setPosts(updated);
      setDraft({});
      setSuccess(`Saved monthly fees for ${changes.length} ${changes.length === 1 ? "post" : "posts"}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  function reload() {
    setError("");
    setPosts(null);
    setDraft({});
    setAttempt((value) => value + 1);
  }

  return <Stack spacing={2.5}>
    <Box>
      <Typography variant="h5" component="h1" sx={{ fontWeight: 800, color: "#193f36" }}>पदनिहाय मासिक वर्गणी</Typography>
      <Typography color="text.secondary" variant="body2">Set the monthly membership fee for each post in whole rupees.</Typography>
    </Box>
    {error && <Alert severity="error" action={<Button color="inherit" size="small" onClick={reload} disabled={saving}>
      {changes.length ? "Discard edits & reload" : "Reload"}
    </Button>}>{error}</Alert>}
    {success && <Alert severity="success">{success}</Alert>}
    <Paper variant="outlined" sx={{ borderRadius: 2, overflow: "hidden" }}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} justifyContent="space-between" alignItems={{ sm: "center" }} sx={{ p: 2 }}>
        <Box><Typography component="h2" variant="h6" fontWeight={700}>पद सूची / Posts</Typography>
          {posts && <Typography variant="body2" color="text.secondary">{rows.length} posts · {rows.filter((row) => row.monthlyFee != null).length} fees configured</Typography>}
        </Box>
        <TextField size="small" label="पद शोधा / Search posts" value={search} onChange={(event) => setSearch(event.target.value)}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment> } }} />
      </Stack>
      {!posts && !error && <LinearProgress aria-label="Loading post fees" />}
      {posts && <>
        <TableContainer>
          <Table size="small" aria-label="Post-wise monthly membership fees">
            <TableHead sx={{ bgcolor: "#edf4f0" }}><TableRow>
              <TableCell>पद / Post</TableCell><TableCell align="right">Current fee</TableCell><TableCell>Monthly fee (₹)</TableCell>
            </TableRow></TableHead>
            <TableBody>{visible.map((row) => {
              const changed = Object.hasOwn(draft, row.postId);
              const value = changed ? draft[row.postId] : String(row.monthlyFee ?? "");
              const invalidValue = changed && !validFee(value);
              return <TableRow key={row.postId} sx={{ bgcolor: changed ? "#f1f8f4" : "background.paper" }}>
                <TableCell component="th" scope="row" sx={{ py: 1.5 }}>
                  <Typography fontWeight={700}>{postName(row)}</Typography>
                  {row.marathiName && row.englishName && <Typography variant="body2" color="text.secondary">{row.englishName}</Typography>}
                </TableCell>
                <TableCell align="right" sx={{ fontVariantNumeric: "tabular-nums" }}>{row.monthlyFee == null ? "Unset" : currency.format(row.monthlyFee)}</TableCell>
                <TableCell><TextField size="small" value={value} disabled={saving} error={invalidValue}
                  onChange={(event) => edit(row, event.target.value)} placeholder="Enter fee"
                  helperText={invalidValue ? "Enter ₹0 to ₹2,14,74,83,647 in whole rupees." : changed ? "Edited" : undefined}
                  sx={{ width: { xs: 108, sm: 152 } }}
                  slotProps={{ htmlInput: { inputMode: "numeric", "aria-label": `Monthly fee for ${postName(row)}` },
                    input: { startAdornment: <InputAdornment position="start">₹</InputAdornment> } }} /></TableCell>
              </TableRow>;
            })}</TableBody>
          </Table>
        </TableContainer>
        {!visible.length && <Typography sx={{ p: 3 }} color="text.secondary">{rows.length ? "No posts match your search." : "No posts are configured in the post master."}</Typography>}
        <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "center" }} justifyContent="space-between" spacing={1.5}
          sx={{ p: 2, borderTop: "1px solid", borderColor: "divider" }}>
          <Typography variant="body2" color="text.secondary" aria-live="polite">{changes.length ? `${changes.length} unsaved ${changes.length === 1 ? "change" : "changes"}` : "No pending changes"}</Typography>
          <Stack direction="row" spacing={1}>
            <Button disabled={saving || !changes.length} onClick={() => setDraft({})}>Discard edits</Button>
            <Button variant="contained" disabled={saving || !changes.length || invalid} onClick={save}>{saving ? "Saving…" : "Save changes"}</Button>
          </Stack>
        </Stack>
      </>}
    </Paper>
  </Stack>;
}
