import React, { useEffect, useRef, useState } from "react";
import {
  Alert, Box, Button, CircularProgress, Paper, Stack, Table, TableBody, TableCell,
  TableContainer, TableHead, TablePagination, TableRow, Typography,
} from "@mui/material";
import { useAuth } from "../auth/AuthContext";
import ApmcSelect from "../components/ApmcSelect";
import { RetiredEmployeeFilter, RetirementStatus } from "../components/RetirementStatus";
import MemberManagement from "./MemberManagement";
import { collectionRequest } from "./paymentCollectionsApi";

const PAGE_SIZE = 25;

export default function MemberRegisterPage({ committee }) {
  const { auth, refreshAccessToken } = useAuth();
  const session = useRef({ auth, refreshAccessToken });
  session.current = { auth, refreshAccessToken };
  const [selectedApmcId, setApmcId] = useState("");
  const apmcId = committee?.apmcId || selectedApmcId;
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState(0);
  const [retiredOnly, setRetiredOnly] = useState(false);
  const [result, setResult] = useState(null);
  const lookup = `${apmcId}:${attempt}`;
  const current = result?.lookup === lookup ? result : null;
  const rows = (current?.rows || []).filter((member) => committee || (member.retirementStatus === "RETIRED") === retiredOnly);
  const visiblePage = Math.min(page, Math.max(0, Math.ceil(rows.length / PAGE_SIZE) - 1));

  useEffect(() => {
    const controller = new AbortController();
    const query = apmcId ? `?apmcId=${encodeURIComponent(apmcId)}` : "";
    collectionRequest("/members" + query, { signal: controller.signal }, session)
      .then((data) => {
        if (!Array.isArray(data)) throw new Error("Could not read the member list.");
        if (!controller.signal.aborted) setResult({ lookup, rows: data });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ lookup, error: error.message });
      });
    return () => controller.abort();
  }, [apmcId, lookup]);

  const renderRegister = ({ busy, actionCells }) => <Stack spacing={2.5}>
        <Typography component="h1" variant="h4">Member Register</Typography>
        <Paper variant="outlined">
          <Box sx={{ p: 2.5, display: "flex", flexDirection: { xs: "column", md: "row" }, alignItems: "flex-start", gap: { xs: 1, md: 3 } }}>
            {committee ? <Typography>{committee.name}</Typography> : <ApmcSelect value={apmcId} disabled={busy} onChange={({ target }) => {
              setApmcId(String(target.value));
              setPage(0);
            }} />}
            {!committee && <RetiredEmployeeFilter checked={retiredOnly} disabled={busy} onChange={(checked) => { setRetiredOnly(checked); setPage(0); }} />}
          </Box>
          {!current && <Box sx={{ p: 2.5 }}><CircularProgress size={24} aria-label="Loading members" /></Box>}
          {current?.error && <Alert severity="error" action={<Button color="inherit" onClick={() => {
            setAttempt((previous) => previous + 1);
          }}>Retry</Button>}>{current.error}</Alert>}
          {current && !current.error && (
            <>
              <TableContainer sx={{ maxHeight: 540 }}>
                <Table size="small" stickyHeader aria-label="Member Register">
                  <TableHead><TableRow>
                    <TableCell>Member ID</TableCell><TableCell>Marathi name</TableCell>
                    <TableCell>English name</TableCell>
                    {!committee && <><TableCell>APMC ID</TableCell><TableCell>{retiredOnly ? "Retirement status" : "Retirement Date"}</TableCell></>}
                    <TableCell>Edit</TableCell><TableCell>Delete</TableCell>
                  </TableRow></TableHead>
                  <TableBody>
                    {rows.slice(visiblePage * PAGE_SIZE, (visiblePage + 1) * PAGE_SIZE).map((member) => (
                      <TableRow key={member.memberId} hover>
                        <TableCell>{member.memberId}</TableCell>
                        <TableCell>{member.memberNameMarathi || "—"}</TableCell>
                        <TableCell>{member.memberNameEnglish || "—"}</TableCell>
                        {!committee && <><TableCell>{member.apmcId || "—"}</TableCell>
                          <TableCell><RetirementStatus member={member} hideLabel={member.retirementStatus === "NOT_RETIRED"} /></TableCell></>}
                        {actionCells(member.memberId, member.memberNameMarathi || member.memberNameEnglish || member.memberId, member.retirementStatus)}
                      </TableRow>
                    ))}
                    {!rows.length && <TableRow><TableCell colSpan={committee ? 5 : 7}>No members found.</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </TableContainer>
              <TablePagination component="div" count={rows.length} page={visiblePage} rowsPerPage={PAGE_SIZE}
                rowsPerPageOptions={[PAGE_SIZE]} onPageChange={(_, next) => setPage(next)} />
            </>
          )}
        </Paper>
      </Stack>;

  return (
    <MemberManagement title="Member Register" deleteLabel="Delete" committee={committee} onChanged={() => setAttempt((previous) => previous + 1)}>
      {renderRegister}
    </MemberManagement>
  );
}
