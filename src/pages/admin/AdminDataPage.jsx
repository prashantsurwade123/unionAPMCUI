import React, { useState } from "react";
import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, InputAdornment, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import OperatorDashboard from "../OperatorDashboard";

export default function AdminDataPage({ page }) {
  // Keyed by route in App so filters reset when moving to a different page.
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState(null);
  const rows = page.rows.filter((row) => row.join(" ").toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()) && (!status || row[3] === status));
  const statuses = [...new Set(page.rows.map((row) => row[3]))];
  return <OperatorDashboard activeSection={page.label}>
    <Stack spacing={3}>
      <Box><Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>अ‍ॅडमिन / {page.label}</Typography><Typography component="h1" variant="h4">{page.label}</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>{page.description}</Typography></Box>
      <Alert severity="info">नमुना माहिती — ही सर्व नोंद प्रात्यक्षिकासाठी आहे. कोणताही बदल जतन किंवा प्रकाशित केला जात नाही.</Alert>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" }, gap: 2 }}>
        {[["नमुना नोंदी", page.rows.length], ["स्थिती प्रकार", statuses.length], ["शोध परिणाम", rows.length]].map(([label, value]) => <Paper key={label} variant="outlined" sx={{ p: 2.5 }}><Typography color="text.secondary" variant="body2">{label}</Typography><Typography variant="h4">{value}</Typography></Paper>)}
      </Box>
      <Paper variant="outlined" sx={{ overflow: "hidden" }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ p: 2.5 }}>
          <TextField label="नोंदी शोधा" value={query} onChange={(event) => setQuery(event.target.value)} fullWidth slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon /></InputAdornment> } }} />
          <TextField select label="स्थिती" value={status} onChange={(event) => setStatus(event.target.value)} sx={{ minWidth: { sm: 200 } }}><MenuItem value="">सर्व स्थिती</MenuItem>{statuses.map((value) => <MenuItem key={value} value={value}>{value}</MenuItem>)}</TextField>
        </Stack>
        <TableContainer tabIndex={0} role="region" aria-label={page.label} sx={{ overflowX: "auto" }}>
          <Table sx={{ minWidth: 650 }}><caption style={{ textAlign: "left", padding: 16 }}>नमुना नोंदी: {rows.length} / {page.rows.length}</caption><TableHead><TableRow>{[...page.columns, "तपशील"].map((column) => <TableCell key={column} scope="col">{column}</TableCell>)}</TableRow></TableHead><TableBody>
            {rows.map((row) => <TableRow key={row[0]} hover>{row.map((value, index) => <TableCell key={index}>{index === 3 ? <Chip label={value} size="small" variant="outlined" /> : value}</TableCell>)}<TableCell><Button onClick={() => setSelected(row)} aria-label={`${row[0]} तपशील पहा`}>पहा</Button></TableCell></TableRow>)}
            {!rows.length && <TableRow><TableCell colSpan={5} sx={{ textAlign: "center", py: 5 }}>नोंदी सापडल्या नाहीत.<Button onClick={() => { setQuery(""); setStatus(""); }} sx={{ ml: 1 }}>शोध साफ करा</Button></TableCell></TableRow>}
          </TableBody></Table>
        </TableContainer>
      </Paper>
    </Stack>
    <Dialog open={Boolean(selected)} onClose={() => setSelected(null)} fullWidth maxWidth="sm" aria-labelledby="admin-record-title"><DialogTitle id="admin-record-title">{page.label} — तपशील</DialogTitle><DialogContent><Alert severity="info" sx={{ mb: 2 }}>नमुना नोंद</Alert><Box component="dl" sx={{ m: 0 }}>{selected?.map((value, index) => <Box key={index} sx={{ py: 1.5, borderBottom: "1px solid", borderColor: "divider" }}><Typography component="dt" variant="body2" color="text.secondary">{page.columns[index]}</Typography><Typography component="dd" sx={{ m: 0, fontWeight: 600 }}>{value}</Typography></Box>)}</Box></DialogContent><DialogActions><Button onClick={() => setSelected(null)}>बंद करा</Button></DialogActions></Dialog>
  </OperatorDashboard>;
}
