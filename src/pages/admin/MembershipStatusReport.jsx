import React, { useCallback, useEffect, useState } from "react";
import {
  Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent,
  DialogContentText, DialogTitle, MenuItem, Paper, Snackbar, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from "@mui/material";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import dayjs from "dayjs";
import OperatorDashboard from "../OperatorDashboard";
import RegistrationForm from "../Registrationform";
import ApmcSelect from "../../components/ApmcSelect";
import { useAuth } from "../../auth/AuthContext";

const valueOf = (member, ...keys) => {
  for (const key of keys) {
    if (member?.[key] != null && member[key] !== "") return member[key];
  }
  return "";
};

const memberId = (member) => valueOf(member, "member_id", "memberId", "id");
const memberName = (member) => valueOf(member, "member_name_english", "memberNameEnglish", "name", "member_name_marathi", "memberNameMarathi") || "—";
const apmcName = (member) => valueOf(member, "apmc_name", "apmcName", "apmc_name_mr", "apmcNameMr", "apmc_id", "apmcId") || "—";
const joiningDate = (member) => {
  const date = valueOf(member, "doj");
  return date && dayjs(date).isValid() ? dayjs(date).format("DD MMM YYYY") : "—";
};

function membersFromResponse(data) {
  if (Array.isArray(data)) return data;
  for (const key of ["members", "data", "content", "items"]) {
    if (Array.isArray(data?.[key])) return data[key];
  }
  throw new Error("सभासदांची यादी योग्य स्वरूपात मिळाली नाही.");
}

async function authenticatedFetch(url, options, auth, refreshAccessToken) {
  const send = (token) => fetch(url, {
    ...options,
    headers: {
      ...(options?.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  let response = await send(auth?.accessToken);
  if (response.status === 401 && !options?.signal?.aborted) {
    const refreshedAuth = await refreshAccessToken();
    response = await send(refreshedAuth.accessToken);
  }
  return response;
}

async function responseError(response, fallback) {
  const body = await response.json().catch(() => ({}));
  throw new Error(body.message || body.error || fallback);
}

export default function MembershipStatusReport({ overview = false, postWise = false }) {
  const { auth, refreshAccessToken } = useAuth();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedApmcId, setSelectedApmcId] = useState("");
  const [selectedApmc, setSelectedApmc] = useState(null);
  const [postId, setPostId] = useState("");
  const [posts, setPosts] = useState([]);
  const [postsError, setPostsError] = useState(false);
  const [postsAttempt, setPostsAttempt] = useState(0);
  const [page, setPage] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [reload, setReload] = useState(0);
  const title = postWise ? "पदनिहाय सभासद अहवाल" : overview ? "सभासद आढावा" : "सभासद सक्रियता अहवाल";
  const columns = overview
    ? ["सभासद क्रमांक", "नाव", "Edit", "हटवा"]
    : postWise ? ["पद", "बाजार समिती", "सभासद क्रमांक", "नाव"]
    : ["सभासद क्रमांक", "नाव", "बाजार समिती", "पद", "नियुक्ती दिनांक", "मोबाईल क्रमांक"];

  useEffect(() => {
    if (!postWise) return undefined;
    const controller = new AbortController();
    authenticatedFetch("/api/v1/members/posts", { signal: controller.signal }, auth, refreshAccessToken)
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const options = await response.json();
        if (!Array.isArray(options)) throw new Error();
        if (!controller.signal.aborted) {
          setPosts(options);
          setPostsError(false);
        }
      })
      .catch(() => { if (!controller.signal.aborted) setPostsError(true); });
    return () => controller.abort();
  }, [auth, refreshAccessToken, postWise, postsAttempt]);

  const loadMembers = useCallback(async (signal) => {
    const shouldLoad = !overview || selectedApmcId !== "";
    setLoading(shouldLoad);
    setLoadError("");
    setMembers([]);
    setHasNext(false);
    if (!shouldLoad) return;
    try {
      const params = new URLSearchParams({ page: String(page) });
      if (selectedApmcId !== "") params.set("apmcId", selectedApmcId);
      if (postWise && postId !== "") params.set("postId", postId);
      const url = overview ? `/api/v1/payment-collections/members?apmcId=${encodeURIComponent(selectedApmcId)}&orderByPost=true`
        : `/api/v1/members/${postWise ? "post-wise-report" : "activity-report"}?${params}`;
      const response = await authenticatedFetch(url, { signal }, auth, refreshAccessToken);
      if (!response.ok) await responseError(response, "सभासदांची माहिती आणता आली नाही.");
      const data = await response.json().catch(() => { throw new Error("सभासदांची संपूर्ण माहिती मिळाली नाही. पुन्हा प्रयत्न करा."); });
      if (!overview && (!Array.isArray(data?.rows) || typeof data.hasNext !== "boolean")) {
        throw new Error("अहवालाची माहिती योग्य स्वरूपात मिळाली नाही.");
      }
      if (!signal?.aborted) {
        setMembers(overview ? membersFromResponse(data) : data.rows);
        setHasNext(!overview && data.hasNext);
      }
    } catch (error) {
      if (!signal?.aborted) setLoadError(error.message || "सभासदांची माहिती आणता आली नाही.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [auth, refreshAccessToken, overview, postWise, postId, selectedApmcId, page]);

  useEffect(() => {
    const controller = new AbortController();
    loadMembers(controller.signal);
    return () => controller.abort();
  }, [loadMembers, reload]);

  const rows = members;
  const openEditor = async (member) => {
    setBusy(true);
    setFeedback(null);
    try {
      const response = await authenticatedFetch(`/api/v1/members/${encodeURIComponent(memberId(member))}`, {}, auth, refreshAccessToken);
      if (!response.ok) await responseError(response, "सभासदाची सविस्तर माहिती आणता आली नाही.");
      setEditing(await response.json());
    } catch (error) {
      setFeedback({ severity: "error", message: error.message });
    } finally {
      setBusy(false);
    }
  };
  const saveComplete = () => {
    setEditing(null);
    setFeedback({ severity: "success", message: "सभासदाची माहिती यशस्वीरीत्या अद्ययावत झाली." });
    setReload((previous) => previous + 1);
  };

  const confirmDelete = async () => {
    const id = memberId(deleting);
    if (id === "") {
      setFeedback({ severity: "error", message: "या सभासदाचा आयडी उपलब्ध नसल्यामुळे नोंद हटवता येत नाही." });
      setDeleting(null);
      return;
    }
    setBusy(true);
    setDeleteError("");
    try {
      const response = await authenticatedFetch(`/api/v1/members/${encodeURIComponent(id)}`, { method: "DELETE" }, auth, refreshAccessToken);
      if (!response.ok) await responseError(response, "सभासदाची नोंद हटवता आली नाही.");
      setDeleting(null);
      setFeedback({ severity: "success", message: "सभासदाची नोंद हटवली." });
      setReload((previous) => previous + 1);
    } catch (error) {
      setDeleteError(error.message || "सभासदाची नोंद हटवता आली नाही.");
    } finally {
      setBusy(false);
    }
  };

  if (editing) {
    return <OperatorDashboard activeSection={title} fullWidth>
      <Stack spacing={2}>
        <RegistrationForm
          key={memberId(editing)}
          embedded
          memberToEdit={editing}
          onUpdateSuccess={saveComplete}
          onCancel={() => setEditing(null)}
        />
      </Stack>
      <Snackbar open={Boolean(feedback)} autoHideDuration={5000} onClose={() => setFeedback(null)} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        {feedback && <Alert severity={feedback.severity} onClose={() => setFeedback(null)}>{feedback.message}</Alert>}
      </Snackbar>
    </OperatorDashboard>;
  }

  return <OperatorDashboard activeSection={title}>
    <Stack spacing={3}>
      <Box>
        <Typography component="h1" variant="h4">{title}</Typography>
      </Box>
      {loadError && <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => setReload((previous) => previous + 1)}>पुन्हा प्रयत्न करा</Button>}>{loadError}</Alert>}
      <Paper variant="outlined" sx={{ overflow: "hidden" }}>
        <Box sx={postWise ? {
          p: 2.5, display: "grid", gridTemplateColumns: { xs: "1fr", sm: "minmax(200px, 280px) minmax(240px, 460px)" },
          gap: 2,
        } : { p: 2.5, maxWidth: 560 }}>
          {postWise && (
            <TextField select fullWidth size="small" label="पद" value={postId}
              onChange={(event) => { setPostId(event.target.value); setPage(0); }}>
              <MenuItem value="">सर्व पदे</MenuItem>
              {posts.map((post) => <MenuItem key={post.postId} value={String(post.postId)}>
                {post.marathiName || post.englishName || post.postId}
              </MenuItem>)}
            </TextField>
          )}
          <ApmcSelect
            value={selectedApmcId}
            disabled={busy}
            onChange={(event) => {
              if (overview) {
                if (String(event.target.value) === String(selectedApmcId)) return;
                setMembers([]);
                setLoading(Boolean(event.target.value));
              }
              setSelectedApmcId(event.target.value);
              setPage(0);
              setSelectedApmc(event.target.apmc || null);
            }}
          />
          {postWise && !selectedApmcId && <Typography variant="body2" color="text.secondary" sx={{ gridColumn: "1 / -1" }}>
            सर्व बाजार समित्यांमधील सभासद दिसत आहेत.
          </Typography>}
          {postWise && postsError && <Alert severity="warning" sx={{ gridColumn: "1 / -1" }}
            action={<Button color="inherit" size="small" onClick={() => setPostsAttempt((previous) => previous + 1)}>पुन्हा प्रयत्न करा</Button>}>
            पदांची यादी मिळाली नाही.
          </Alert>}
        </Box>
        {overview && !selectedApmcId ? (
          <Box sx={{ px: 2.5, pb: 2.5 }}><Alert severity="info">सभासद पाहण्यासाठी बाजार समिती निवडा.</Alert></Box>
        ) : <TableContainer tabIndex={0} role="region" aria-label={title} sx={{ overflowX: "auto" }}>
          <Table sx={{ minWidth: 700 }}>
            <caption style={{ textAlign: "left", padding: 16 }}>दिसणारे सभासद: {rows.length}</caption>
            <TableHead><TableRow>
              {columns.map((heading) => <TableCell key={heading} scope="col">{heading}</TableCell>)}
            </TableRow></TableHead>
            <TableBody>
              {loading ? <TableRow><TableCell colSpan={columns.length} sx={{ textAlign: "center", py: 5 }}><CircularProgress size={24} aria-label="सभासद माहिती लोड होत आहे" /></TableCell></TableRow> :
                rows.map((member, index) => {
                  const id = memberId(member);
                  return <TableRow key={id || `${memberName(member)}-${index}`} hover>
                    {postWise && <>
                      <TableCell>{valueOf(member, "role") || "—"}</TableCell>
                      <TableCell>{selectedApmc?.name || apmcName(member)}</TableCell>
                    </>}
                    <TableCell>{id || "—"}</TableCell>
                    <TableCell>{memberName(member)}</TableCell>
                    {overview ? <>
                      <TableCell><Button size="small" startIcon={<EditRoundedIcon />} onClick={() => openEditor(member)} disabled={!id || busy}>Edit</Button></TableCell>
                      <TableCell><Button size="small" color="error" startIcon={<DeleteOutlineRoundedIcon />} onClick={() => {
                        setDeleteError("");
                        setDeleting(member);
                      }} disabled={!id || busy}>हटवा</Button></TableCell>
                    </> : !postWise && <>
                      <TableCell>{selectedApmc?.name || apmcName(member)}</TableCell>
                      <TableCell>{valueOf(member, "role") || "—"}</TableCell>
                      <TableCell>{joiningDate(member)}</TableCell>
                      <TableCell>{valueOf(member, "mobile_no2", "mobileNo2") || "—"}</TableCell>
                    </>}
                  </TableRow>;
                })}
              {!loading && !loadError && rows.length === 0 && <TableRow><TableCell colSpan={columns.length} sx={{ textAlign: "center", py: 5 }}>सभासद नोंदी सापडल्या नाहीत.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </TableContainer>}
        {!overview && (page > 0 || hasNext) && <Stack direction="row" alignItems="center" justifyContent="flex-end" spacing={2} sx={{ p: 2 }}>
          <Button disabled={loading || page === 0} onClick={() => setPage(page - 1)}>मागील</Button>
          <Typography variant="body2">पृष्ठ {page + 1}</Typography>
          <Button disabled={loading || !hasNext} onClick={() => setPage(page + 1)}>पुढील</Button>
        </Stack>}
      </Paper>
    </Stack>
    <Dialog open={Boolean(deleting)} onClose={() => !busy && setDeleting(null)} aria-labelledby="delete-member-title">
      <DialogTitle id="delete-member-title">सभासदाची नोंद हटवायची?</DialogTitle>
      <DialogContent>
        <DialogContentText>{memberName(deleting || {})} यांची नोंद कायमची हटवली जाईल. ही कृती पूर्ववत करता येणार नाही.</DialogContentText>
        {deleteError && <Alert severity="error" sx={{ mt: 2 }}>{deleteError}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setDeleting(null)} disabled={busy}>रद्द करा</Button>
        <Button color="error" variant="contained" onClick={confirmDelete} disabled={busy} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : null}>हटवा</Button>
      </DialogActions>
    </Dialog>
    <Snackbar open={Boolean(feedback)} autoHideDuration={5000} onClose={() => setFeedback(null)} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
      {feedback && <Alert severity={feedback.severity} onClose={() => setFeedback(null)}>{feedback.message}</Alert>}
    </Snackbar>
  </OperatorDashboard>;
}
