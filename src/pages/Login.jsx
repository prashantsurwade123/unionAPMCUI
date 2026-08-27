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

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/operator/dashboard";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login({ username, password });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ bgcolor: "background.hero", py: { xs: 6, md: 10 }, minHeight: "calc(100vh - 160px)" }}>
      <Container maxWidth="sm">
        <Paper sx={{ p: { xs: 4, md: 6 }, borderRadius: 3 }} elevation={3}>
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
              name="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              sx={{ mb: 3 }}
            />
            <TextField
              fullWidth
              required
              type="password"
              label="पासवर्ड"
              name="password"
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
              endIcon={loading ? <CircularProgress size={20} /> : null}
            >
              सदस्य म्हणून लॉगिन करा
            </Button>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}
