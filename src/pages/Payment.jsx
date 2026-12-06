import React, { useEffect, useRef, useState } from "react";
import {
  Alert, Box, Button, Checkbox, CircularProgress, Grid, InputAdornment, MenuItem, Paper, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from "@mui/material";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import ApmcSelect from "../components/ApmcSelect";
import { useAuth } from "../auth/AuthContext";
import { collectionRequest, formatPaymentAmount } from "./paymentCollectionsApi";

const amountPattern = /^\d{1,17}(\.\d{1,2})?$/;

export default function Payment({ receiptPath = "/payment/receipts" }) {
  const { auth, refreshAccessToken } = useAuth();
  const session = useRef({ auth, refreshAccessToken });
  session.current = { auth, refreshAccessToken };

  const [apmcId, setApmcId] = useState("");
  const [members, setMembers] = useState([]);
  const [selected, setSelected] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [months, setMonths] = useState({ fromMonth: null, toMonth: null });
  const [showRemarks, setShowRemarks] = useState(false);
  const [values, setValues] = useState(() => ({
    receiptDate: dayjs().format("YYYY-MM-DD"),
    modeName: "Cash", modeNo: "", modeDate: "", remarks: "",
  }));
  const [saveError, setSaveError] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    const query = apmcId === "" ? "" : `?apmcId=${encodeURIComponent(apmcId)}`;
    collectionRequest("/members" + query, { signal: controller.signal }, session)
      .then((rows) => {
        if (!Array.isArray(rows)) throw new Error("The member list could not be read.");
        if (!controller.signal.aborted) setMembers(rows);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setLoadError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [apmcId, attempt]);

  const changeApmc = ({ target }) => {
    if (String(target.value) === String(apmcId)) return;
    setMembers([]);
    setSelected({});
    setSaveError("");
    setReceipt(null);
    setLoadError("");
    setLoading(true);
    setApmcId(target.value);
  };
  const changeField = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  };
  const changeMonth = (field, value) => {
    setMonths((current) => {
      const clearToMonth = field === "fromMonth" && value?.isValid()
        && current.toMonth?.isBefore(value, "month");
      return { ...current, [field]: value, ...(clearToMonth && { toMonth: null }) };
    });
  };
  const { fromMonth, toMonth } = months;
  const periodKey = fromMonth?.isValid() && toMonth?.isValid()
    && !toMonth.isBefore(fromMonth, "month")
    ? `${fromMonth.format("YYYY-MM")}/${toMonth.format("YYYY-MM")}` : "";
  const monthCount = periodKey
    ? toMonth.startOf("month").diff(fromMonth.startOf("month"), "month") + 1 : 0;
  const periodAmount = ({ memberId, monthlyFee }) => {
    const override = selected[memberId];
    if (monthlyFee == null || override?.periodKey === periodKey) return override?.amount ?? "";
    return monthCount ? String(monthlyFee * monthCount) : "";
  };
  const toggleMember = (id, checked) => {
    setSelected((current) => {
      const next = { ...current };
      if (checked) next[id] = null;
      else delete next[id];
      return next;
    });
  };
  const payments = members.filter(({ memberId }) => selected[memberId] !== undefined)
    .map((member) => ({ memberId: String(member.memberId), amount: periodAmount(member) }));
  const allSelected = members.length > 0 && payments.length === members.length;
  const selectAll = (event) => {
    setSelected(event.target.checked
      ? Object.fromEntries(members.map(({ memberId }) => [memberId, selected[memberId] ?? null]))
      : {});
  };

  const submit = async (event) => {
    event.preventDefault();
    if (submitting.current || !payments.length) return;
    setSaveError("");
    setReceipt(null);
    if (!months.fromMonth?.isValid() || !months.toMonth?.isValid()) {
      setSaveError("Choose both From month and To month.");
      return;
    }
    if (months.toMonth.isBefore(months.fromMonth, "month")) {
      setSaveError("To month must be the same as or later than From month.");
      return;
    }
    if (payments.some(({ amount }) => !amountPattern.test(amount) || Number(amount) <= 0)) {
      setSaveError("Enter a positive amount with up to two decimal places for every selected member.");
      return;
    }

    submitting.current = true;
    setSaving(true);
    try {
      const result = await collectionRequest("", {
        method: "POST",
        body: JSON.stringify({
          ...values,
          fromMonth: months.fromMonth.format("YYYY-MM"),
          toMonth: months.toMonth.format("YYYY-MM"),
          apmcId: apmcId === "" ? null : String(apmcId),
          modeNo: values.modeNo.trim() || null,
          modeDate: values.modeDate || null,
          remarks: values.remarks.trim() || null,
          payments,
        }),
      }, session);
      setReceipt(result);
      setSelected({});
    } catch (error) {
      setSaveError(error.message);
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  };

  const dateField = (name, label, required = false) => (
    <TextField name={name} label={label} type="date" value={values[name]}
      onChange={changeField} required={required} fullWidth disabled={saving}
      slotProps={{ inputLabel: { shrink: true } }} />
  );

  const monthField = (name, label) => {
    const earliestMonth = name === "toMonth" && months.fromMonth?.isValid()
      ? months.fromMonth.startOf("month")
      : undefined;
    return (
      <DatePicker label={label} views={["year", "month"]} openTo="month"
        value={months[name]} onChange={(value) => changeMonth(name, value)} disabled={saving}
        minDate={earliestMonth}
        slotProps={{
          textField: {
            fullWidth: true,
            helperText: earliestMonth && `Available from ${earliestMonth.format("MMM YYYY")}. Earlier months are disabled.`,
          },
          openPickerButton: { "aria-label": `Choose ${label.toLowerCase()}` },
          monthButton: earliestMonth && {
            sx: {
              "&&:disabled": {
                bgcolor: "action.disabledBackground",
                color: "text.secondary",
                textDecoration: "line-through",
              },
            },
          },
        }} />
    );
  };

  return (
    <Paper variant="outlined" sx={{ overflow: "hidden", borderRadius: 2 }}>
      <Stack direction="row" spacing={2}
        sx={{ px: { xs: 2, sm: 4 }, py: 3, bgcolor: "#176b59", color: "white", alignItems: "center" }}>
        <PaymentsRoundedIcon fontSize="large" />
        <Box>
          <Typography variant="h5" component="h1" color="inherit">वार्षिक वर्गणी नोंद</Typography>
          <Typography variant="body2" color="inherit">Annual membership payment collection</Typography>
        </Box>
      </Stack>

      <Stack component="form" onSubmit={submit} spacing={3} sx={{ p: { xs: 2, sm: 4 } }}>
        <ApmcSelect value={apmcId} onChange={changeApmc} disabled={saving} />

        <Box>
          <Typography variant="h6" component="h2" sx={{ mb: 1.5 }}>पावती तपशील / Receipt details</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Choose the first and last months covered by the payment.
          </Typography>
          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6, md: 4 }}>{monthField("fromMonth", "From month")}</Grid>
              <Grid size={{ xs: 12, sm: 6, md: 4 }}>{monthField("toMonth", "To month")}</Grid>
              <Grid size={{ xs: 12, sm: 6, md: 4 }}>{dateField("receiptDate", "Receipt date", true)}</Grid>
            </Grid>
          </LocalizationProvider>
          <Grid container spacing={2} sx={{ mt: 2 }}>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <TextField name="modeName" label="Payment mode" select fullWidth required disabled={saving}
                value={values.modeName} onChange={changeField}>
                <MenuItem value="Cash">Cash</MenuItem>
                <MenuItem value="Cheque">Cheque</MenuItem>
                <MenuItem value="Online">Online</MenuItem>
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <TextField name="modeNo" label="Payment reference" fullWidth disabled={saving}
                value={values.modeNo} onChange={changeField} slotProps={{ htmlInput: { maxLength: 100 } }} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>{dateField("modeDate", "Payment mode date")}</Grid>
            <Grid size={12}>
              <Stack spacing={1} sx={{ alignItems: "flex-start" }}>
                <Button type="button" size="small" disabled={saving} aria-expanded={showRemarks}
                  onClick={() => setShowRemarks((visible) => !visible)}>
                  {showRemarks ? "Hide remarks" : "Show remarks"}
                </Button>
                {showRemarks && (
                  <TextField name="remarks" label="Remarks" multiline minRows={2} fullWidth disabled={saving}
                    value={values.remarks} onChange={changeField} slotProps={{ htmlInput: { maxLength: 1000 } }} />
                )}
              </Stack>
            </Grid>
          </Grid>
        </Box>

        <Box>
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "baseline", mb: 1 }}>
            <Typography variant="h6" component="h2">सभासद / Members</Typography>
            {!loading && !loadError && (
              <Typography variant="body2" color="text.secondary">
                {payments.length} selected of {members.length}
              </Typography>
            )}
          </Stack>

          {loading ? <CircularProgress size={26} aria-label="Loading members" /> : loadError ? (
            <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => {
              setLoadError("");
              setLoading(true);
              setAttempt((previous) => previous + 1);
            }}>Retry</Button>}>{loadError}</Alert>
          ) : !members.length ? (
            <Alert severity="info">No members found for this APMC.</Alert>
          ) : (
            <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 400 }}>
              <Table stickyHeader size="small" aria-label="Members available for payment collection">
                <TableHead>
                  <TableRow>
                    <TableCell padding="checkbox">
                      <Checkbox checked={allSelected} indeterminate={payments.length > 0 && !allSelected}
                        disabled={saving} onChange={selectAll}
                        slotProps={{ input: { "aria-label": "Select all listed members" } }} />
                    </TableCell>
                    <TableCell>Member name</TableCell>
                    <TableCell>APMC ID</TableCell>
                    <TableCell>Period amount (₹)</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {members.map((member) => {
                    const { memberId, memberNameMarathi, memberNameEnglish, apmcId: memberApmcId } = member;
                    const checked = selected[memberId] !== undefined;
                    const name = memberNameMarathi || memberNameEnglish || `Member ${memberId}`;
                    return (
                      <TableRow key={memberId} hover selected={checked}>
                        <TableCell padding="checkbox">
                          <Checkbox checked={checked} disabled={saving}
                            onChange={(event) => toggleMember(memberId, event.target.checked)}
                            slotProps={{ input: { "aria-label": `Select ${name} (${memberId})` } }} />
                        </TableCell>
                        <TableCell component="th" scope="row">{name}</TableCell>
                        <TableCell>{memberApmcId || "—"}</TableCell>
                        <TableCell sx={{ width: 160 }}>
                          {checked && (
                            <TextField size="small" fullWidth required disabled={saving}
                              value={periodAmount(member)}
                              onChange={(event) => setSelected((current) => ({
                                ...current, [memberId]: { amount: event.target.value, periodKey },
                              }))}
                              slotProps={{
                                input: { startAdornment: <InputAdornment position="start">₹</InputAdornment> },
                                htmlInput: { inputMode: "decimal", "aria-label": `Amount for ${name} (${memberId})` },
                              }} />
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>

        {saveError && <Alert severity="error">{saveError}</Alert>}
        {receipt && (
          <Alert severity="success" action={
            <Button color="inherit" size="small" href={`${receiptPath}?receiptId=${encodeURIComponent(receipt.receiptId)}`}>
              पावती प्रिंट / Print receipt
            </Button>
          }>
            Receipt #{receipt.receiptId} saved for {receipt.memberCount} member(s). Total {formatPaymentAmount(receipt.totalAmount)}.
          </Alert>
        )}
        <Box>
          <Button type="submit" variant="contained" color="secondary" startIcon={<PaymentsRoundedIcon />}
            disabled={saving || loading || !payments.length}>
            {saving ? "Saving…" : "पावती जतन करा / Save receipt"}
          </Button>
        </Box>
      </Stack>
    </Paper>
  );
}
