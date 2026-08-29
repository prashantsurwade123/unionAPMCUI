import React, { useState } from "react";
import { Alert, Avatar, Box, Button, Divider, Grid, InputAdornment, MenuItem, Paper, Snackbar, TextField, Typography } from "@mui/material";
import AccountBalanceWalletRoundedIcon from "@mui/icons-material/AccountBalanceWalletRounded";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import RestartAltRoundedIcon from "@mui/icons-material/RestartAltRounded";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import { useAuth } from "../auth/AuthContext";

const initialValues = { payment_id: "", amount: "", bank_name: "", cheque_date: null, cheque_no: "", financial_year: "", payment_date: null, payment_mode: "", payment_type: "", receipt_date: null, receipt_no: "", remarks: "", status: "", transaction_reference: "", member_id: "" };
const menuProps = { PaperProps: { sx: { minWidth: 260 } }, MenuListProps: { sx: { whiteSpace: "normal" } } };

export default function Payment() {
  const { auth } = useAuth();
  const [values, setValues] = useState(initialValues);
  const [open, setOpen] = useState(false);
  const change = (field) => (event) => setValues((current) => ({ ...current, [field]: event.target.value }));
  const changeDate = (field) => (date) => setValues((current) => ({ ...current, [field]: date }));
  const reset = () => { setValues(initialValues); setOpen(false); };
  const submit = (event) => {
    event.preventDefault();
    console.log("Payment payload:", { ...values, created_by: auth?.username || "", created_ts: dayjs().toISOString(), cheque_date: values.cheque_date ? dayjs(values.cheque_date).toISOString() : null, payment_date: values.payment_date ? dayjs(values.payment_date).toISOString() : null, receipt_date: values.receipt_date ? dayjs(values.receipt_date).toISOString() : null });
    setOpen(true);
  };
  const formStyles = { width: "100%", "& .MuiGrid-item": { minWidth: 0 }, "& .MuiTextField-root": { width: "100%" }, "& .MuiOutlinedInput-root": { borderRadius: 1.75, bgcolor: "#fbfcfd", transition: "background-color 160ms ease, box-shadow 160ms ease", "&:hover": { bgcolor: "#fff" }, "&.Mui-focused": { bgcolor: "#fff", boxShadow: "0 0 0 3px rgba(61,139,61,.13)" } }, "& .MuiInputLabel-root.Mui-focused": { color: "secondary.dark" } };

  return <Paper elevation={0} sx={{ overflow: "hidden", border: "1px solid #dce7e2", borderRadius: 2 }}>
    <Box sx={{ px: { xs: 2.5, md: 5 }, py: { xs: 3, md: 3.5 }, color: "white", bgcolor: "#176b59", display: "flex", alignItems: { xs: "flex-start", sm: "center" }, justifyContent: "space-between", gap: 2, flexWrap: "wrap" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
        <Avatar sx={{ width: 52, height: 52, bgcolor: "rgba(255,255,255,.16)", border: "1px solid rgba(255,255,255,.26)" }}><AccountBalanceWalletRoundedIcon fontSize="large" /></Avatar>
        <Box><Typography variant="h5" sx={{ color: "inherit" }}>वार्षिक वर्गणी नोंद</Typography><Typography variant="body2" sx={{ mt: .5, color: "rgba(255,255,255,.78)" }}>Annual Membership Payment · सुरक्षित आर्थिक नोंद</Typography></Box>
      </Box>
      <Box sx={{ px: 1.5, py: .75, borderRadius: 99, bgcolor: "rgba(255,255,255,.12)", border: "1px solid rgba(255,255,255,.2)", fontSize: ".8rem", fontWeight: 700 }}>* आवश्यक माहिती भरा</Box>
    </Box>

    <Box sx={{ p: { xs: 2.5, sm: 3.5, md: 5 } }}>
      <Box component="form" onSubmit={submit} noValidate sx={formStyles}>
        <LocalizationProvider dateAdapter={AdapterDayjs}>
          <SectionTitle>सभासद व वर्गणी माहिती</SectionTitle>
          <Grid container spacing={2}>
            <Field><TextField label="सभासद आयडी (Member ID)" value={values.member_id} onChange={change("member_id")} /></Field>
            <Field><TextField label="पेमेंट आयडी" value={values.payment_id} onChange={change("payment_id")} /></Field>
            <Field><TextField label="रक्कम" type="number" value={values.amount} onChange={change("amount")} InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }} /></Field>
            <Field><TextField label="आर्थिक वर्ष" placeholder="उदा. 2025-26" value={values.financial_year} onChange={change("financial_year")} /></Field>
            <Field><TextField select label="पेमेंट प्रकार" value={values.payment_type} onChange={change("payment_type")} SelectProps={{ MenuProps: menuProps }}><MenuItem value="Membership">वार्षिक वर्गणी</MenuItem><MenuItem value="Fine">दंड</MenuItem><MenuItem value="Other">इतर</MenuItem></TextField></Field>
            <Field><DatePicker label="पेमेंट दिनांक" value={values.payment_date} onChange={changeDate("payment_date")} renderInput={(params) => <TextField {...params} />} /></Field>
          </Grid>

          <SectionTitle>पेमेंट व बँक तपशील</SectionTitle>
          <Grid container spacing={2}>
            <Field><TextField select label="पेमेंट पद्धत" value={values.payment_mode} onChange={change("payment_mode")} SelectProps={{ MenuProps: menuProps }}><MenuItem value="Cash">रोख</MenuItem><MenuItem value="Cheque">धनादेश</MenuItem><MenuItem value="Online">ऑनलाइन</MenuItem></TextField></Field>
            <Field><TextField label="बँकेचे नाव" value={values.bank_name} onChange={change("bank_name")} /></Field>
            <Field><TextField label="धनादेश क्रमांक" value={values.cheque_no} onChange={change("cheque_no")} /></Field>
            <Field><DatePicker label="धनादेश दिनांक" value={values.cheque_date} onChange={changeDate("cheque_date")} renderInput={(params) => <TextField {...params} />} /></Field>
            <Grid item xs={12}><TextField label="व्यवहार संदर्भ क्रमांक" value={values.transaction_reference} onChange={change("transaction_reference")} /></Grid>
          </Grid>

          <SectionTitle>पावती व नोंद तपशील</SectionTitle>
          <Grid container spacing={2}>
            <Field><TextField label="पावती क्रमांक" value={values.receipt_no} onChange={change("receipt_no")} /></Field>
            <Field><DatePicker label="पावती दिनांक" value={values.receipt_date} onChange={changeDate("receipt_date")} renderInput={(params) => <TextField {...params} />} /></Field>
            <Field><TextField select label="स्थिती" value={values.status} onChange={change("status")} SelectProps={{ MenuProps: menuProps }}><MenuItem value="Pending">प्रलंबित</MenuItem><MenuItem value="Completed">पूर्ण</MenuItem><MenuItem value="Cancelled">रद्द</MenuItem></TextField></Field>
            <Field><TextField label="नोंद करणारे" value={auth?.username || ""} InputProps={{ readOnly: true }} /></Field>
            <Grid item xs={12}><TextField label="शेरा" multiline minRows={3} value={values.remarks} onChange={change("remarks")} /></Grid>
          </Grid>
        </LocalizationProvider>

        <Divider sx={{ mt: 5, mb: 2.5 }} />
        <Box sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: 2, bgcolor: "rgba(11,31,77,.035)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, flexWrap: "wrap" }}>
          <Typography variant="body2" color="text.secondary">कृपया जतन करण्यापूर्वी पेमेंट आणि पावतीची माहिती तपासा.</Typography>
          <Box sx={{ display: "flex", gap: 1.25, flexWrap: "wrap" }}>
            <Button type="button" variant="outlined" startIcon={<RestartAltRoundedIcon />} onClick={reset}>रिसेट करा</Button>
            <Button type="submit" variant="contained" color="secondary" size="large" startIcon={<PaymentsRoundedIcon />} sx={{ px: { xs: 2.5, sm: 4 } }}>पेमेंट जतन करा</Button>
          </Box>
        </Box>
      </Box>
    </Box>
    <Snackbar open={open} autoHideDuration={3000} onClose={() => setOpen(false)}><Alert onClose={() => setOpen(false)} severity="success" sx={{ width: "100%" }}>पेमेंटची नोंद यशस्वीरीत्या जतन झाली.</Alert></Snackbar>
  </Paper>;
}

function Field({ children }) { return <Grid item xs={12} sm={6}>{children}</Grid>; }
function SectionTitle({ children }) { return <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, mt: 4.5, mb: 2.25 }}><Box sx={{ width: 8, height: 28, borderRadius: 99, background: "linear-gradient(180deg,#4caf50,#2e6b2e)", boxShadow: "0 2px 6px rgba(61,139,61,.28)" }} /><Typography variant="subtitle1" sx={{ color: "primary.main", fontWeight: 800 }}>{children}</Typography><Box sx={{ height: 1, flexGrow: 1, bgcolor: "rgba(11,31,77,.1)" }} /></Box>; }
