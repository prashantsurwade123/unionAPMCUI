import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "react-router-dom";
import {
  Alert, Autocomplete, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  MenuItem, Paper, Stack, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, TextField, Typography,
} from "@mui/material";
import PrintRoundedIcon from "@mui/icons-material/PrintRounded";
import dayjs from "dayjs";
import { useAuth } from "../auth/AuthContext";
import ApmcSelect from "../components/ApmcSelect";
import { RetirementStatus, retirementOption } from "../components/RetirementStatus";
import { collectionRequest, formatPaymentAmount } from "./paymentCollectionsApi";
import "./PrintPaymentReceipt.css";

const formatDate = (date) => date && dayjs(date).isValid() ? dayjs(date).format("DD MMM YYYY") : "—";
const memberName = (row) => row.memberNameMarathi || row.memberNameEnglish || "—";
const memberOptionName = (row) => [row.memberNameMarathi, row.memberNameEnglish].filter(Boolean).join(" / ")
  || `Member ${row.memberId}`;
const modeLabel = { Cash: "रोख / Cash", Cheque: "धनादेश / Cheque", Online: "ऑनलाइन / Online" };

function paymentDuration({ fromDate, toDate }) {
  if (!fromDate || !toDate) return "—";
  const from = dayjs(fromDate);
  const to = dayjs(toDate);
  if (!from.isValid() || !to.isValid() || to.isBefore(from, "day")) return "—";
  const months = to.startOf("month").diff(from.startOf("month"), "month") + 1;
  const period = months === 1 ? from.format("MMM YYYY") : `${from.format("MMM YYYY")} – ${to.format("MMM YYYY")}`;
  return `${period} (${months} ${months === 1 ? "महिना" : "महिने"})`;
}

function receiptTotal(payments) {
  const total = payments.reduce((sum, { amount }) => {
    const [rupees, paise = ""] = amount.split(".");
    return sum + window.BigInt(rupees + paise.padEnd(2, "0"));
  }, window.BigInt(0)).toString().padStart(3, "0");
  return formatPaymentAmount(total.slice(0, -2) + "." + total.slice(-2));
}

function ReceiptDocument({ receipt, register }) {
  const sharedPeriod = receipt.payments.every(({ fromDate, toDate }) =>
    fromDate === receipt.fromDate && toDate === receipt.toDate);
  const details = [
    ["पावती क्रमांक / Receipt no.", receipt.receiptId],
    ["पावती दिनांक / Receipt date", formatDate(receipt.receiptDate)],
    ["भरणा क्रमांक / Payment no.", register && receipt.paymentId],
    ["देयक पद्धत / Payment mode", modeLabel[receipt.modeName] || receipt.modeName],
    ["व्यवहार संदर्भ / Reference", receipt.modeNo],
    ["व्यवहार दिनांक / Mode date", receipt.modeDate && formatDate(receipt.modeDate)],
    ["पासून / From", sharedPeriod && formatDate(receipt.fromDate)],
    ["पर्यंत / To", sharedPeriod && formatDate(receipt.toDate)],
  ];
  return (
    <article className="member-receipt-document" aria-label="Member payment receipt">
      <header className="member-receipt-header">
        <p>महाराष्ट्र राज्य बाजार समिती कर्मचारी संघ</p>
        <h2>वर्गणी पावती</h2>
        <p>Membership Payment Receipt</p>
      </header>
      <dl className="member-receipt-details">
        {details.filter(([, value]) => value).map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
        {!sharedPeriod && <div className="member-receipt-mixed-periods">
          <dt>सभासदनिहाय कालावधी / From – To by member</dt>
          {receipt.payments.map((payment) => (
            <dd key={payment.paymentId}>{memberName(payment)} (#{payment.memberId}) · {formatDate(payment.fromDate)} – {formatDate(payment.toDate)}</dd>
          ))}
        </div>}
      </dl>
      <table className="member-receipt-period">
        <thead><tr>
          <th>सभासद क्रमांक / Member ID</th><th>सभासदाचे नाव / Member name</th>
          <th>पद / Post</th><th>बाजार समिती / APMC</th><th>जमा रक्कम / Amount paid</th>
        </tr></thead>
        <tbody>{receipt.payments.map((payment) => (
          <tr key={payment.paymentId}>
            <td>{payment.memberId}</td><td>{memberName(payment)}</td>
            <td>{payment.postName?.trim() || "पद नोंदलेले नाही"}</td>
            <td>{payment.apmcName?.trim() || payment.apmcId || "—"}</td>
            <td>{formatPaymentAmount(payment.amount)}</td>
          </tr>
        ))}</tbody>
        <tfoot><tr><th colSpan={4} scope="row">एकूण / Total</th><td>{receiptTotal(receipt.payments)}</td></tr></tfoot>
      </table>
      <footer>सभासद प्रत / Member copy</footer>
    </article>
  );
}

export function ReceiptPreview({ row, register, session, onClose, justSaved = false }) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const { receiptId, paymentId } = row;
  useEffect(() => {
    const controller = new AbortController();
    collectionRequest(`/receipts?receiptId=${encodeURIComponent(receiptId)}`, { signal: controller.signal }, session)
      .then((data) => {
        if (!Array.isArray(data)) throw new Error("The receipt details could not be read.");
        const payments = data.filter((payment) =>
          payment.receiptId === receiptId && (!register || payment.paymentId === paymentId));
        if (!payments.length) throw new Error("The selected receipt could not be found.");
        if (!controller.signal.aborted) setResult({ receipt: { ...payments[0], payments } });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ error: error.message });
      });
    return () => controller.abort();
  }, [receiptId, paymentId, register, session, attempt]);

  const retry = () => {
    setResult(null);
    setAttempt((previous) => previous + 1);
  };
  const receipt = result?.receipt;
  useEffect(() => {
    if (!justSaved || !receipt) return;
    window.addEventListener("afterprint", onClose);
    return () => window.removeEventListener("afterprint", onClose);
  }, [justSaved, receipt, onClose]);

  return <>
    <Dialog
      open
      onClose={onClose}
      aria-labelledby="receipt-preview-title"
      fullWidth
      maxWidth="md"
      slotProps={{
        backdrop: { sx: { bgcolor: "rgba(12, 30, 26, 0.52)", backdropFilter: "blur(6px)" } },
        paper: { sx: {
          bgcolor: "#fff",
          backgroundImage: "none",
          color: "#182924",
          border: "1px solid #dce7e2",
          borderRadius: 3,
        } },
      }}
    >
      <DialogTitle id="receipt-preview-title">पावती पूर्वावलोकन / Receipt preview</DialogTitle>
      <DialogContent dividers sx={{
        px: { xs: 1, sm: 3 },
        "& .member-receipt-document": { maxWidth: "none", border: 0, p: { xs: 1, sm: 2 } },
      }}>
        {justSaved && <Alert severity="success">
          Receipt #{receiptId} saved for {row.memberCount} member(s). Total {formatPaymentAmount(row.totalAmount)}.
        </Alert>}
        {!result && <CircularProgress size={26} aria-label="Loading receipt details" />}
        {result?.error && <Alert severity="error" action={<Button color="inherit" onClick={retry}>Retry</Button>}>
          {result.error}
        </Alert>}
        {receipt && <ReceiptDocument receipt={receipt} register={register} />}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose}>Close</Button>
        <Button variant="contained" color="secondary" startIcon={<PrintRoundedIcon />}
          disabled={!receipt} onClick={() => window.print()}>पावती प्रिंट / Print receipt</Button>
      </DialogActions>
    </Dialog>
    {receipt && createPortal(<div className="receipt-print-sheet">
      <ReceiptDocument receipt={receipt} register={register} />
    </div>, document.body)}
  </>;
}

export default function PrintPaymentReceipt({ register = false, committee }) {
  const { auth, refreshAccessToken } = useAuth();
  const session = useRef({ auth, refreshAccessToken });
  session.current = { auth, refreshAccessToken };

  const [params, setParams] = useSearchParams();
  const key = params.has("receiptId") ? "receiptId" : "memberId";
  const query = params.get(key)?.trim() || "";
  const fromMonth = register ? "" : params.get("fromMonth") || "";
  const toMonth = register ? "" : params.get("toMonth") || "";
  const hasFilters = Boolean(query || fromMonth || toMonth);
  const [searchType, setSearchType] = useState(() => params.has("memberId") ? "member" : "receiptId");
  const [selectedApmcId, setApmcId] = useState("");
  const apmcId = committee?.apmcId || selectedApmcId;
  const [member, setMember] = useState(null);
  const [memberList, setMemberList] = useState(null);
  const [memberAttempt, setMemberAttempt] = useState(0);
  const memberLookup = `${apmcId}:${memberAttempt}`;
  const activeMemberList = memberList?.lookup === memberLookup ? memberList : null;
  const loadingMembers = Boolean(apmcId) && !activeMemberList;
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState(0);
  const [result, setResult] = useState(null);
  const [selected, setSelected] = useState(null);
  const lookup = `${register}:${key}:${query}:${fromMonth}:${toMonth}:${page}:${attempt}`;
  const currentResult = result?.lookup === lookup ? result : null;
  const rows = currentResult?.rows || [];
  const receipt = rows.find((row) => row.id === selected);

  useEffect(() => {
    const controller = new AbortController();
    const paginated = !register || !query;
    const search = new URLSearchParams();
    if (paginated) search.set("page", String(page));
    if (!register) search.set("grouped", "true");
    if (query) search.set(key, query);
    if (fromMonth) search.set("fromMonth", fromMonth);
    if (toMonth) search.set("toMonth", toMonth);
    const path = paginated ? `/receipts/list?${search}` : `/receipts?${search}`;
    collectionRequest(path, { signal: controller.signal }, session)
      .then((data) => {
        const rows = paginated ? data?.rows : data;
        if (!Array.isArray(rows)) throw new Error("The receipt results could not be read.");
        const groupedRows = new Map();
        for (const payment of rows) {
          const id = register ? payment.paymentId : payment.receiptId;
          if (!groupedRows.has(id)) groupedRows.set(id, { ...payment, id, payments: [] });
          groupedRows.get(id).payments.push(payment);
        }
        if (!controller.signal.aborted) {
          setResult({ lookup, rows: [...groupedRows.values()], hasNext: paginated && data.hasNext });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ lookup, error: error.message });
      });
    return () => controller.abort();
  }, [key, query, fromMonth, toMonth, lookup, page, register]);

  useEffect(() => {
    if (searchType !== "member" || !apmcId) return undefined;
    const controller = new AbortController();
    collectionRequest(`/members?apmcId=${encodeURIComponent(apmcId)}`, { signal: controller.signal }, session)
      .then((options) => {
        if (!Array.isArray(options)) throw new Error("The member list could not be read.");
        if (!controller.signal.aborted) setMemberList({ lookup: memberLookup, options });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setMemberList({ lookup: memberLookup, error: error.message });
      });
    return () => controller.abort();
  }, [apmcId, memberLookup, searchType]);

  const changeApmc = ({ target }) => {
    if (String(target.value) === apmcId) return;
    setApmcId(String(target.value));
    setMember(null);
    setMemberList(null);
  };

  const searchReceipts = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const searchKey = searchType === "member" ? "memberId" : "receiptId";
    const value = searchType === "member" ? member?.memberId
      : form.get("searchId")?.trim();
    if (register && !value) return;
    const filters = new URLSearchParams();
    if (value) filters.set(searchKey, value);
    for (const field of ["fromMonth", "toMonth"]) {
      const month = form.get(field);
      if (month) filters.set(field, month);
    }
    setSelected(null);
    setPage(0);
    setAttempt((previous) => previous + 1);
    setParams(filters);
  };

  const clearSearch = () => {
    setSelected(null);
    setPage(0);
    setSearchType("receiptId");
    setApmcId("");
    setMember(null);
    setMemberList(null);
    setAttempt((previous) => previous + 1);
    setParams({});
  };

  const changePage = (nextPage) => {
    setSelected(null);
    setPage(nextPage);
  };

  return (
    <Paper variant="outlined" sx={{ overflow: "hidden", borderRadius: 2 }}>
      <Box sx={{ px: { xs: 2, sm: 4 }, py: 3, bgcolor: "#176b59", color: "white" }}>
        <Typography variant="h5" component="h1" color="inherit">{register ? "Payment Register" : "पावती प्रिंट"}</Typography>
        <Typography variant="body2" color="inherit">
          {register ? "Browse saved member payments." : "Find and print a saved receipt."}
        </Typography>
      </Box>
      <Stack spacing={3} sx={{ p: { xs: 2, sm: 4 } }}>
        <Box component="form" onSubmit={searchReceipts}
          sx={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: 2 }}>
          {!register && [
            ["fromMonth", "From month", fromMonth],
            ["toMonth", "To month", toMonth],
          ].map(([name, label, value]) => (
            <TextField key={`${name}:${value}`} name={name} label={label} type="month" defaultValue={value}
              size="small" sx={{ width: { xs: "100%", sm: 175 } }}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: "0001-01", max: "9999-12" } }} />
          ))}
          <TextField select name="searchType" label="Search by" value={searchType}
            onChange={(event) => setSearchType(event.target.value)}
            size="small" sx={{ width: { xs: "100%", sm: 190 } }}>
            <MenuItem value="receiptId">Receipt number</MenuItem>
            <MenuItem value="member">Member name</MenuItem>
          </TextField>
          {searchType === "member" ? (
            <>
              <Box sx={{ width: { xs: "100%", sm: 260 } }}>
                {committee ? <Typography>{committee.name}</Typography> : <ApmcSelect value={apmcId} onChange={changeApmc} />}
              </Box>
              <Autocomplete
                size="small" sx={{ width: { xs: "100%", sm: 280 } }}
                options={activeMemberList?.options || []} value={member}
                onChange={(_, option) => setMember(option)} loading={loadingMembers}
                disabled={!apmcId || Boolean(activeMemberList?.error)}
                getOptionKey={(option) => option.memberId} getOptionLabel={memberOptionName}
                renderOption={retirementOption}
                isOptionEqualToValue={(option, value) => option.memberId === value.memberId}
                noOptionsText="No members found for this APMC"
                renderInput={(input) => <TextField {...input} label="सभासदाचे नाव / Member name"
                  helperText={!apmcId ? "Choose an APMC first." : undefined} />}
              />
            </>
          ) : (
            <TextField key={query} name="searchId" label="Receipt number" defaultValue={key === "receiptId" ? query : ""}
              size="small" required={register} slotProps={{ htmlInput: { inputMode: "numeric", pattern: "[0-9]{1,19}", maxLength: 19 } }}
              sx={{ width: { xs: "100%", sm: 220 } }} />
          )}
          <Button type="submit" variant="contained" disabled={register && searchType === "member" && (!member || loadingMembers)}>
            शोधा / Search
          </Button>
          {hasFilters && <Button type="button" onClick={clearSearch}>Show all receipts</Button>}
        </Box>

        {searchType === "member" && activeMemberList?.error && <Alert severity="error" action={
          <Button color="inherit" onClick={() => setMemberAttempt((previous) => previous + 1)}>Retry members</Button>
        }>{activeMemberList.error}</Alert>}
        {!currentResult && <CircularProgress size={26} aria-label="Loading receipts" />}
        {currentResult?.error && <Alert severity="error" action={
          <Button color="inherit" onClick={() => setAttempt((previous) => previous + 1)}>Retry</Button>
        }>{currentResult.error}</Alert>}
        {currentResult && !currentResult.error && !rows.length && <Alert severity="info">No saved payments found.</Alert>}
        {rows.length > 0 && (
          <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 340 }}>
            <Table size="small" stickyHeader aria-label={register ? "Payment Register" : query ? "Matching member payments" : "Saved member receipts"}>
              <TableHead><TableRow>
                <TableCell>Receipt no.</TableCell><TableCell>Receipt date</TableCell>
                {register && <TableCell>Member</TableCell>}
                <TableCell>APMC Name</TableCell>
                {!register && <TableCell>कालावधी / Duration</TableCell>}
                {register && <><TableCell>Payment period</TableCell><TableCell>Payment mode</TableCell></>}
                <TableCell align="right">Amount paid</TableCell><TableCell>Receipt preview</TableCell>
              </TableRow></TableHead>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id} selected={receipt?.id === row.id}>
                    <TableCell>{row.receiptId}</TableCell>
                    <TableCell>{formatDate(row.receiptDate)}</TableCell>
                    {register && <TableCell>{memberName(row)}<div><RetirementStatus member={row} /></div></TableCell>}
                    <TableCell>{[...new Set(row.payments.map((payment) => payment.apmcName?.trim()).filter(Boolean))].join(", ") || "—"}</TableCell>
                    {!register && <TableCell>
                      {[...new Set(row.payments.map(paymentDuration))].map((period) => <div key={period}>{period}</div>)}
                    </TableCell>}
                    {register && <>
                      <TableCell>{formatDate(row.fromDate)} – {formatDate(row.toDate)}</TableCell>
                      <TableCell>{modeLabel[row.modeName] || row.modeName}</TableCell>
                    </>}
                    <TableCell align="right">{receiptTotal(row.payments)}</TableCell>
                    <TableCell><Button size="small" onClick={() => setSelected(row.id)}
                      aria-label={`Preview receipt ${row.receiptId}${register ? ` for member ${row.memberId}` : ""}`}>Preview</Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
        {(page > 0 || currentResult?.hasNext) && (
          <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end", alignItems: "center" }}>
            <Typography variant="body2">Page {page + 1}</Typography>
            <Button disabled={!page || !currentResult} onClick={() => changePage(page - 1)}>Previous</Button>
            <Button disabled={!currentResult?.hasNext} onClick={() => changePage(page + 1)}>Next</Button>
          </Stack>
        )}
        {receipt && <ReceiptPreview key={receipt.id} row={receipt} register={register}
          session={session} onClose={() => setSelected(null)} />}
      </Stack>
    </Paper>
  );
}
