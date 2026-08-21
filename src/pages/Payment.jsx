import React, { useState } from "react";
import {
  Box,
  Container,
  Typography,
  Grid,
  TextField,
  MenuItem,
  Button,
  Snackbar,
  Alert,
} from "@mui/material";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import { useAuth } from "../auth/AuthContext";

export default function Payment() {
  const { auth } = useAuth();
  const [values, setValues] = useState({
    payment_id: "",
    amount: "",
    bank_name: "",
    cheque_date: null,
    cheque_no: "",
    financial_year: "",
    payment_date: null,
    payment_mode: "",
    payment_type: "",
    receipt_date: null,
    receipt_no: "",
    remarks: "",
    status: "",
    transaction_reference: "",
    member_id: "",
  });

  const [open, setOpen] = useState(false);

  const handleChange = (field) => (e) => {
    const val = e?.target ? e.target.value : e;
    setValues((v) => ({ ...v, [field]: val }));
  };

  const handleDateChange = (field) => (date) => {
    setValues((v) => ({ ...v, [field]: date }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      ...values,
      created_by: auth?.username || "",
      created_ts: dayjs().toISOString(),
      cheque_date: values.cheque_date ? dayjs(values.cheque_date).toISOString() : null,
      payment_date: values.payment_date ? dayjs(values.payment_date).toISOString() : null,
      receipt_date: values.receipt_date ? dayjs(values.receipt_date).toISOString() : null,
    };

    console.log("Payment payload:", payload);
    setOpen(true);
  };

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h5" sx={{ mb: 3 }}>
        Payment entry
      </Typography>

      <Box component="form" onSubmit={handleSubmit}>
        <LocalizationProvider dateAdapter={AdapterDayjs}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Payment ID"
                fullWidth
                value={values.payment_id}
                onChange={handleChange("payment_id")}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Amount"
                type="number"
                fullWidth
                value={values.amount}
                onChange={handleChange("amount")}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Bank Name"
                fullWidth
                value={values.bank_name}
                onChange={handleChange("bank_name")}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <DatePicker
                label="Cheque Date"
                value={values.cheque_date}
                onChange={handleDateChange("cheque_date")}
                renderInput={(params) => <TextField fullWidth {...params} />}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Cheque No"
                fullWidth
                value={values.cheque_no}
                onChange={handleChange("cheque_no")}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Financial Year"
                fullWidth
                value={values.financial_year}
                onChange={handleChange("financial_year")}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <DatePicker
                label="Payment Date"
                value={values.payment_date}
                onChange={handleDateChange("payment_date")}
                renderInput={(params) => <TextField fullWidth {...params} />}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Payment Mode"
                select
                fullWidth
                value={values.payment_mode}
                onChange={handleChange("payment_mode")}
                SelectProps={{
                  MenuProps: {
                    PaperProps: { sx: { minWidth: 260 } },
                    MenuListProps: { sx: { whiteSpace: "normal" } },
                  },
                }}
              >
                <MenuItem sx={{ whiteSpace: "normal" }} value="Cash">
                  Cash
                </MenuItem>
                <MenuItem sx={{ whiteSpace: "normal" }} value="Cheque">
                  Cheque
                </MenuItem>
                <MenuItem sx={{ whiteSpace: "normal" }} value="Online">
                  Online
                </MenuItem>
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Payment Type"
                select
                fullWidth
                value={values.payment_type}
                onChange={handleChange("payment_type")}
                SelectProps={{
                  MenuProps: {
                    PaperProps: { sx: { minWidth: 260 } },
                    MenuListProps: { sx: { whiteSpace: "normal" } },
                  },
                }}
              >
                <MenuItem sx={{ whiteSpace: "normal" }} value="Membership">
                  Membership
                </MenuItem>
                <MenuItem sx={{ whiteSpace: "normal" }} value="Fine">
                  Fine
                </MenuItem>
                <MenuItem sx={{ whiteSpace: "normal" }} value="Other">
                  Other
                </MenuItem>
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6}>
              <DatePicker
                label="Receipt Date"
                value={values.receipt_date}
                onChange={handleDateChange("receipt_date")}
                renderInput={(params) => <TextField fullWidth {...params} />}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Receipt No"
                fullWidth
                value={values.receipt_no}
                onChange={handleChange("receipt_no")}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                label="Remarks"
                fullWidth
                multiline
                rows={3}
                value={values.remarks}
                onChange={handleChange("remarks")}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Status"
                select
                fullWidth
                value={values.status}
                onChange={handleChange("status")}
                SelectProps={{
                  MenuProps: {
                    PaperProps: { sx: { minWidth: 260 } },
                    MenuListProps: { sx: { whiteSpace: "normal" } },
                  },
                }}
              >
                <MenuItem sx={{ whiteSpace: "normal" }} value="Pending">
                  Pending
                </MenuItem>
                <MenuItem sx={{ whiteSpace: "normal" }} value="Completed">
                  Completed
                </MenuItem>
                <MenuItem sx={{ whiteSpace: "normal" }} value="Cancelled">
                  Cancelled
                </MenuItem>
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Transaction Reference"
                fullWidth
                value={values.transaction_reference}
                onChange={handleChange("transaction_reference")}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Member ID"
                fullWidth
                value={values.member_id}
                onChange={handleChange("member_id")}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Created By"
                fullWidth
                value={auth?.username || ""}
                InputProps={{ readOnly: true }}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Created TS"
                fullWidth
                value={dayjs().format()}
                InputProps={{ readOnly: true }}
              />
            </Grid>

            <Grid item xs={12} sx={{ display: "flex", justifyContent: "flex-end" }}>
              <Button type="submit" variant="contained" color="primary">
                Save Payment
              </Button>
            </Grid>
          </Grid>
        </LocalizationProvider>
      </Box>

      <Snackbar open={open} autoHideDuration={3000} onClose={() => setOpen(false)}>
        <Alert onClose={() => setOpen(false)} severity="success" sx={{ width: "100%" }}>
          Payment saved (console logged)
        </Alert>
      </Snackbar>
    </Container>
  );
}
