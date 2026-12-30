import React, { useEffect, useRef, useState } from "react";
import {
  Alert, Box, Button, Checkbox, CircularProgress, Grid, InputAdornment, MenuItem, Paper, Stack,
  Dialog, DialogActions, DialogContent, DialogTitle,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from "@mui/material";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import ApmcSelect from "../components/ApmcSelect";
import { useAuth } from "../auth/AuthContext";
import { ReceiptPreview } from "./PrintPaymentReceipt";
import { collectionRequest } from "./paymentCollectionsApi";

const amountPattern = /^\d{1,17}(\.\d{1,2})?$/;

function changeRange(range, field, value) {
  const clearEnd = field === "fromMonth" && value?.isValid() && range.toMonth?.isBefore(value, "month");
  return { ...range, [field]: value, ...(clearEnd && { toMonth: null }) };
}

function monthCount({ fromMonth, toMonth }) {
  if (!fromMonth?.isValid() || !toMonth?.isValid()) return 0;
  return Math.max(0, toMonth.startOf("month").diff(fromMonth.startOf("month"), "month") + 1);
}

function rangeKey(range) {
  return monthCount(range) ? range.fromMonth.format("YYYY-MM") + "/" + range.toMonth.format("YYYY-MM") : "";
}

function rangeLabel(range) {
  const count = monthCount(range);
  if (!count) return "Choose months";
  const first = range.fromMonth.format("MMM YYYY");
  return count === 1 ? first : `${first} – ${range.toMonth.format("MMM YYYY")} (${count} महिने)`;
}

function MonthField({ name, label, period, onChange, disabled }) {
  const earliestMonth = name === "toMonth" && period.fromMonth?.isValid()
    ? period.fromMonth.startOf("month") : undefined;
  return <DatePicker label={label} views={["year", "month"]} openTo="month"
    value={period[name]} onChange={(value) => onChange(name, value)} disabled={disabled}
    minDate={earliestMonth}
    slotProps={{
      textField: {
        fullWidth: true,
        helperText: earliestMonth && `Available from ${earliestMonth.format("MMM YYYY")}. Earlier months are disabled.`,
      },
      openPickerButton: { "aria-label": `Choose ${label.toLowerCase()}` },
      monthButton: earliestMonth && {
        sx: { "&&:disabled": { bgcolor: "action.disabledBackground", color: "text.secondary", textDecoration: "line-through" } },
      },
    }} />;
}

function EmployeePeriodDialog({ employee, individual, onApply, onClose }) {
  const [draft, setDraft] = useState(employee.period);
  const change = (field, value) => setDraft((current) => changeRange(current, field, value));
  return <Dialog open onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="employee-period-title">
    <DialogTitle id="employee-period-title">वर्गणी कालावधी / Employee period</DialogTitle>
    <DialogContent>
      <Stack spacing={2} sx={{ pt: 1 }}>
        <Typography>{employee.name} (#{employee.id})</Typography>
        <LocalizationProvider dateAdapter={AdapterDayjs}>
          <MonthField name="fromMonth" label="Employee from month" period={draft} onChange={change} />
          <MonthField name="toMonth" label="Employee to month" period={draft} onChange={change} />
        </LocalizationProvider>
      </Stack>
    </DialogContent>
    <DialogActions sx={{ flexWrap: "wrap" }}>
      {individual && <Button onClick={() => onApply(null)}>Use shared period</Button>}
      <Button onClick={onClose}>Cancel</Button>
      <Button variant="contained" disabled={!monthCount(draft)} onClick={() => onApply(draft)}>Apply period</Button>
    </DialogActions>
  </Dialog>;
}

export default function Payment({ committee }) {
  const [formKey, setFormKey] = useState(0);
  return <PaymentForm key={formKey} committee={committee} onReset={() => setFormKey(key => key + 1)} />;
}

function PaymentForm({ committee, onReset }) {
  const { auth, refreshAccessToken } = useAuth();
  const session = useRef({ auth, refreshAccessToken });
  session.current = { auth, refreshAccessToken };

  const [apmcId, setApmcId] = useState(committee?.apmcId ?? "");
  const [members, setMembers] = useState([]);
  const [selected, setSelected] = useState({});
  const [loading, setLoading] = useState(apmcId !== "");
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [months, setMonths] = useState({ fromMonth: null, toMonth: null });
  const [editor, setEditor] = useState(null);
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
    if (apmcId === "") return;
    const controller = new AbortController();
    const query = `?apmcId=${encodeURIComponent(apmcId)}&eligibleOnly=true`;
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
    setLoading(target.value !== "");
    setApmcId(target.value);
  };
  const changeField = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  };
  const changeMonth = (field, value) => {
    setSaveError("");
    setMonths((current) => changeRange(current, field, value));
  };
  const periodFor = (id) => selected[id]?.period ?? months;
  const beyondRetirement = (member) => {
    const end = periodFor(member.memberId).toMonth;
    return member.retirementStatus === "RETIRED" ||
      (member.dor && end?.isValid() && end.endOf("month").format("YYYY-MM-DD") > member.dor);
  };
  const periodAmount = (member) => {
    if (beyondRetirement(member)) return "";
    const { memberId, monthlyFee } = member;
    const override = selected[memberId];
    const period = periodFor(memberId);
    if (monthlyFee == null || override?.periodKey === rangeKey(period)) return override?.amount ?? "";
    const count = monthCount(period);
    return count ? String(monthlyFee * count) : "";
  };
  const applyPeriod = (period) => {
    const { id } = editor;
    setSelected((current) => ({ ...current, [id]: { ...current[id], period } }));
    setSaveError("");
    setEditor(null);
  };
  const toggleMember = (id, checked) => {
    setSaveError("");
    setSelected((current) => {
      const next = { ...current };
      if (checked) next[id] = null;
      else delete next[id];
      return next;
    });
  };
  const payments = members.filter(({ memberId }) => selected[memberId] !== undefined)
    .map((member) => {
      const custom = selected[member.memberId]?.period;
      return { memberId: String(member.memberId), amount: periodAmount(member),
        ...(custom && { fromMonth: custom.fromMonth.format("YYYY-MM"), toMonth: custom.toMonth.format("YYYY-MM") }) };
    });
  const allSelected = members.length > 0 && payments.length === members.length;
  const selectAll = (event) => {
    setSaveError("");
    setSelected(event.target.checked
      ? Object.fromEntries(members.map(({ memberId }) => [memberId, selected[memberId] ?? null]))
      : {});
  };

  const submit = async (event) => {
    event.preventDefault();
    if (submitting.current || apmcId === "" || !payments.length) return;
    setSaveError("");
    setReceipt(null);
    const ineligible = members.find((member) => selected[member.memberId] !== undefined && beyondRetirement(member));
    if (ineligible) {
      setSaveError(`Check the fee period for employee #${ineligible.memberId}. Retirement date: ${ineligible.dor}.`);
      return;
    }
    const usesShared = payments.some((payment) => !payment.fromMonth);
    if (usesShared && (!months.fromMonth?.isValid() || !months.toMonth?.isValid())) {
      setSaveError("Choose both From month and To month.");
      return;
    }
    if (usesShared && months.toMonth.isBefore(months.fromMonth, "month")) {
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
          ...(usesShared && { fromMonth: months.fromMonth.format("YYYY-MM"), toMonth: months.toMonth.format("YYYY-MM") }),
          apmcId: String(apmcId),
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
        {committee ? <TextField label="बाजार समिती" value={committee.name} disabled fullWidth /> :
          <ApmcSelect value={apmcId} onChange={changeApmc} disabled={saving} />}

        <Box>
          <Typography variant="h6" component="h2" sx={{ mb: 1.5 }}>पावती तपशील / Receipt details</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Choose the shared fee period. Select an employee and use “Change period” for different months.
          </Typography>
          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6, md: 4 }}><MonthField name="fromMonth" label="From month" period={months} onChange={changeMonth} disabled={saving} /></Grid>
              <Grid size={{ xs: 12, sm: 6, md: 4 }}><MonthField name="toMonth" label="To month" period={months} onChange={changeMonth} disabled={saving} /></Grid>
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
            {apmcId !== "" && !loading && !loadError && (
              <Typography variant="body2" color="text.secondary">
                {payments.length} selected of {members.length}
              </Typography>
            )}
          </Stack>

          {apmcId === "" ? (
            <Typography color="text.secondary">Select an APMC to view members.</Typography>
          ) : loading ? <CircularProgress size={26} aria-label="Loading members" /> : loadError ? (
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
                    <TableCell>पद / Post</TableCell>
                    <TableCell>वर्गणी कालावधी / Fee period</TableCell>
                    <TableCell>Period amount (₹)</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {members.map((member) => {
                    const { memberId, memberNameMarathi, memberNameEnglish, postName } = member;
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
                        <TableCell>{postName?.trim() || "पद नोंदलेले नाही"}</TableCell>
                        <TableCell>{checked && <Stack alignItems="flex-start">
                          <Typography variant="body2">{rangeLabel(periodFor(memberId))}</Typography>
                          <Button size="small" disabled={saving} aria-label={`Change period for ${name} (${memberId})`}
                            onClick={() => setEditor({ id: memberId, name, period: periodFor(memberId) })}>
                            {selected[memberId]?.period ? "Individual" : "Shared"} · Change period
                          </Button>
                        </Stack>}</TableCell>
                        <TableCell sx={{ width: 160 }}>
                          {checked && (beyondRetirement(member) ? <Typography color="error" variant="body2">Period exceeds retirement date</Typography> :
                            <TextField size="small" fullWidth required disabled={saving}
                              value={periodAmount(member)}
                              onChange={(event) => setSelected((current) => ({
                                ...current, [memberId]: { ...current[memberId], amount: event.target.value, periodKey: rangeKey(periodFor(memberId)) },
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
        <Box>
          <Button type="submit" variant="contained" color="secondary" startIcon={<PaymentsRoundedIcon />}
            disabled={saving || loading || !payments.length}>
            {saving ? "Saving…" : "पावती जतन करा / Save receipt"}
          </Button>
        </Box>
      </Stack>
      {receipt && <ReceiptPreview row={receipt} session={session} justSaved onClose={onReset} />}
      {editor && <EmployeePeriodDialog employee={editor} individual={Boolean(selected[editor.id]?.period)}
        onApply={applyPeriod} onClose={() => setEditor(null)} />}
    </Paper>
  );
}
