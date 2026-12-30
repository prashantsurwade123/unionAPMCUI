import React, { useCallback, useEffect, useState } from "react";
import {
  Alert, Box, Button, CircularProgress, MenuItem, Paper, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from "@mui/material";
import dayjs from "dayjs";
import MemberManagement from "../MemberManagement";
import { authenticatedFetch, responseError } from "../memberRequests";
import ApmcSelect from "../../components/ApmcSelect";
import { RetiredEmployeeFilter, RetirementFilter, RetirementStatus } from "../../components/RetirementStatus";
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

export default function MembershipStatusReport({ overview = false, postWise = false, pending = false, retirementReview = false }) {
  const { auth, refreshAccessToken } = useAuth();
  const [loadedMembers, setMembers] = useState([]);
  const [retiredOnly, setRetiredOnly] = useState(false);
  const members = overview
    ? loadedMembers.filter(member => (member.retirementStatus === "RETIRED") === retiredOnly)
    : loadedMembers;
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedApmcId, setSelectedApmcId] = useState("");
  const [selectedApmc, setSelectedApmc] = useState(null);
  const [postId, setPostId] = useState("");
  const [retirementStatus, setRetirementStatus] = useState(retirementReview ? "UNKNOWN" : "");
  const [month, setMonth] = useState(() => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit" }).format(new Date()));
  const [posts, setPosts] = useState([]);
  const [postsError, setPostsError] = useState(false);
  const [postsAttempt, setPostsAttempt] = useState(0);
  const [page, setPage] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [reload, setReload] = useState(0);
  const title = retirementReview ? "निवृत्ती अहवाल / Retirement report" : pending ? "थकीत वर्गणी / Pending collections" : postWise ? "पदनिहाय सभासद अहवाल" : overview ? "मेंबर रजिस्टर" : "सभासद सक्रियता अहवाल";
  const columns = overview
    ? ["सभासद क्रमांक", "नाव", retiredOnly ? "Retirement status" : "Retirement Date", "पद", "Edit", "हटवा"]
    : postWise ? ["पद", "बाजार समिती", "सभासद क्रमांक", "नाव", "Retirement status"]
    : ["सभासद क्रमांक", "नाव", "Retirement status", "बाजार समिती", "पद", "नियुक्ती दिनांक", "मोबाईल क्रमांक"];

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
      if (retirementStatus) params.set("retirementStatus", retirementStatus);
      if (pending) params.set("month", month);
      const url = overview ? `/api/v1/payment-collections/members?apmcId=${encodeURIComponent(selectedApmcId)}&orderByPost=true`
        : `/api/v1/members/${pending ? "pending-collections" : postWise ? "post-wise-report" : "activity-report"}?${params}`;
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
  }, [auth, refreshAccessToken, overview, postWise, pending, month, postId, selectedApmcId, page, retirementStatus]);

  useEffect(() => {
    const controller = new AbortController();
    loadMembers(controller.signal);
    return () => controller.abort();
  }, [loadMembers, reload]);

  return <MemberManagement title={title} onChanged={() => setReload((previous) => previous + 1)}>
    {({ busy, actionCells }) => <Stack spacing={3}>
      <Box>
        <Typography component="h1" variant="h4">{title}</Typography>
      </Box>
      {loadError && <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => setReload((previous) => previous + 1)}>पुन्हा प्रयत्न करा</Button>}>{loadError}</Alert>}
      <Paper variant="outlined" sx={{ overflow: "hidden" }}>
        <Box sx={postWise ? {
          p: 2.5, display: "grid", gridTemplateColumns: { xs: "1fr", sm: "minmax(200px, 280px) minmax(240px, 460px)" },
          gap: 2,
        } : overview ? {
          p: 2.5, display: "flex", flexDirection: { xs: "column", md: "row" },
          alignItems: "flex-start", gap: { xs: 1, md: 3 },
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
          {!overview && <RetirementFilter value={retirementStatus} onChange={(status) => { setRetirementStatus(status); setPage(0); }} />}
          {pending && <TextField size="small" label="Fee month" type="month" value={month} onChange={(event) => {
            if (event.target.value) { setMonth(event.target.value); setPage(0); }
          }} />}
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
          {overview && <RetiredEmployeeFilter checked={retiredOnly} disabled={busy} onChange={setRetiredOnly} />}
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
            <caption style={{ textAlign: "left", padding: 16 }}>दिसणारे सभासद: {members.length}</caption>
            <TableHead><TableRow>
              {columns.map((heading) => <TableCell key={heading} scope="col">{heading}</TableCell>)}
            </TableRow></TableHead>
            <TableBody>
              {loading ? <TableRow><TableCell colSpan={columns.length} sx={{ textAlign: "center", py: 5 }}><CircularProgress size={24} aria-label="सभासद माहिती लोड होत आहे" /></TableCell></TableRow> :
                members.map((member, index) => {
                  const id = memberId(member);
                  return <TableRow key={id || `${memberName(member)}-${index}`} hover>
                    {postWise && <>
                      <TableCell>{valueOf(member, "role") || "—"}</TableCell>
                      <TableCell>{selectedApmc?.name || apmcName(member)}</TableCell>
                    </>}
                    <TableCell>{id || "—"}</TableCell>
                    <TableCell>{memberName(member)}</TableCell>
                    <TableCell><RetirementStatus member={member} hideLabel={overview && member.retirementStatus === "NOT_RETIRED"} />{member.retirementIssue &&
                      <Typography variant="caption" display="block">{member.retirementIssue}</Typography>}</TableCell>
                    {overview ? <>
                      <TableCell>{valueOf(member, "postName", "role") || "—"}</TableCell>
                      {actionCells(id, memberName(member), member.retirementStatus)}
                    </> : !postWise && <>
                      <TableCell>{selectedApmc?.name || apmcName(member)}</TableCell>
                      <TableCell>{valueOf(member, "role") || "—"}</TableCell>
                      <TableCell>{joiningDate(member)}</TableCell>
                      <TableCell>{valueOf(member, "mobile_no2", "mobileNo2") || "—"}</TableCell>
                    </>}
                  </TableRow>;
                })}
              {!loading && !loadError && members.length === 0 && <TableRow><TableCell colSpan={columns.length} sx={{ textAlign: "center", py: 5 }}>सभासद नोंदी सापडल्या नाहीत.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </TableContainer>}
        {!overview && (page > 0 || hasNext) && <Stack direction="row" alignItems="center" justifyContent="flex-end" spacing={2} sx={{ p: 2 }}>
          <Button disabled={loading || page === 0} onClick={() => setPage(page - 1)}>मागील</Button>
          <Typography variant="body2">पृष्ठ {page + 1}</Typography>
          <Button disabled={loading || !hasNext} onClick={() => setPage(page + 1)}>पुढील</Button>
        </Stack>}
      </Paper>
    </Stack>}
  </MemberManagement>;
}
