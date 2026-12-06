import React, { useEffect, useRef, useState } from "react";
import {
  Alert, Box, Button, CircularProgress, Paper, Stack, Table, TableBody, TableCell,
  TableContainer, TableHead, TablePagination, TableRow, Typography,
} from "@mui/material";
import { useAuth } from "../auth/AuthContext";
import ApmcSelect from "../components/ApmcSelect";
import OperatorDashboard from "./OperatorDashboard";
import { collectionRequest } from "./paymentCollectionsApi";

const PAGE_SIZE = 25;

export default function MemberRegisterPage() {
  const { auth, refreshAccessToken } = useAuth();
  const session = useRef({ auth, refreshAccessToken });
  session.current = { auth, refreshAccessToken };
  const [apmcId, setApmcId] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState(0);
  const [result, setResult] = useState(null);
  const lookup = `${apmcId}:${attempt}`;
  const current = result?.lookup === lookup ? result : null;
  const rows = current?.rows || [];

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

  return (
    <OperatorDashboard activeSection="Member Register">
      <Stack spacing={2.5}>
        <Typography component="h1" variant="h4">Member Register</Typography>
        <Paper variant="outlined">
          <Box sx={{ p: 2.5 }}>
            <ApmcSelect value={apmcId} onChange={({ target }) => {
              setApmcId(String(target.value));
              setPage(0);
            }} />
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
                    <TableCell>English name</TableCell><TableCell>APMC ID</TableCell>
                  </TableRow></TableHead>
                  <TableBody>
                    {rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((member) => (
                      <TableRow key={member.memberId} hover>
                        <TableCell>{member.memberId}</TableCell>
                        <TableCell>{member.memberNameMarathi || "—"}</TableCell>
                        <TableCell>{member.memberNameEnglish || "—"}</TableCell>
                        <TableCell>{member.apmcId || "—"}</TableCell>
                      </TableRow>
                    ))}
                    {!rows.length && <TableRow><TableCell colSpan={4}>No members found.</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </TableContainer>
              <TablePagination component="div" count={rows.length} page={page} rowsPerPage={PAGE_SIZE}
                rowsPerPageOptions={[PAGE_SIZE]} onPageChange={(_, next) => setPage(next)} />
            </>
          )}
        </Paper>
      </Stack>
    </OperatorDashboard>
  );
}
