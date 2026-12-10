import React, { useState } from "react";
import {
  Box,
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
} from "@mui/material";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { adminPages } from "./admin/adminPages";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname;

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const user = await login({ username, password });
      const isAdmin = user.roles?.includes("APMC_Admin");
      const isOperator = user.roles?.includes("APMC_Operator");
      const isCommitteeAdmin = user.roles?.includes("APMC_SPEC_Admin");
      const dashboard = isAdmin
        ? "/admin/dashboard"
        : isCommitteeAdmin ? "/committee/register" : isOperator ? "/operator/dashboard" : "/";
      const canReturn = (["/admin/dashboard", "/admin/profile", "/admin/members", "/admin/member-password", "/admin/account-role", "/admin/payment-collection",
        "/admin/print-payment-receipt", "/admin/account-status", "/admin/operator-registration", "/admin/users", "/admin/committee-admins",
        ...adminPages.map((page) => "/admin/" + page.slug)].includes(from) && isAdmin) ||
        (["/operator/dashboard", "/operator/profile", "/operator/members", "/operator/payments",
          "/member-registration", "/payment", "/payment/receipts"].includes(from) && isOperator) ||
        (["/committee/register", "/committee/members", "/committee/payment", "/committee/receipts", "/committee/profile"]
          .includes(from) && isCommitteeAdmin);
      navigate(canReturn ? { pathname: from, search: location.state?.from?.search } : dashboard, { replace: true });
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ bgcolor: "background.hero", py: { xs: 6, md: 10 }, minHeight: "calc(100vh - 160px)" }}>
      <Container maxWidth="sm">
        <Paper sx={{ p: { xs: 3, md: 5 }, borderRadius: 3, border: "1px solid", borderColor: "divider", boxShadow: "0 16px 48px rgba(24,61,54,.07)" }} elevation={0}>
          <Typography variant="h4" sx={{ mb: 2, color: "primary.main" }}>
            लॉगिन करा
          </Typography>
          <Typography sx={{ mb: 3, color: "text.secondary" }}>
            कृपया तुमचा APMC खाते नाव आणि पासवर्ड टाका.
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit} noValidate>
            <TextField
              fullWidth
              required
              label="युजरनेम"
              name="username" autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              sx={{ mb: 3 }}
            />
            <TextField
              fullWidth
              required
              type="password"
              label="पासवर्ड"
              name="password" autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              sx={{ mb: 4 }}
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              color="secondary"
              size="large"
              disabled={loading}
              endIcon={loading ? <CircularProgress size={20} color="inherit" /> : null}
            >
              सदस्य म्हणून लॉगिन करा
            </Button>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}
