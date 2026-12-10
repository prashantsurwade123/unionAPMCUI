import React, { useEffect, useRef, useState } from "react";
import { RetirementStatus } from "../components/RetirementStatus";
import { Alert, Avatar, Box, Button, CircularProgress, Paper, Stack, Typography } from "@mui/material";
import { useAuth } from "../auth/AuthContext";
import OperatorDashboard from "./OperatorDashboard";

export default function MemberProfilePage() {
  const { auth, refreshAccessToken } = useAuth();
  const session = useRef({ auth, refreshAccessToken });
  session.current = { auth, refreshAccessToken };
  const username = auth?.username;
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const current = result?.username === username ? result : null;
  const profile = current?.profile;

  useEffect(() => {
    if (!username) return undefined;
    const controller = new AbortController();
    const request = (token) => fetch("/api/v1/members/me/profile", {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    });
    async function load() {
      try {
        let response = await request(session.current.auth?.accessToken);
        if (response.status === 401 && !controller.signal.aborted) {
          response = await request((await session.current.refreshAccessToken()).accessToken);
        }
        if (!response.ok) throw new Error("Profile details could not be loaded.");
        const data = response.status === 204 ? null : await response.json();
        if (!controller.signal.aborted) setResult({ username, profile: data });
      } catch (error) {
        if (!controller.signal.aborted) setResult({ username, error: error.message });
      }
    }
    load();
    return () => controller.abort();
  }, [username, attempt]);

  const name = profile?.memberNameMarathi?.trim() || profile?.memberNameEnglish?.trim() || auth?.displayName || username;
  const fields = [
    ["सभासद क्रमांक / Member ID", profile?.memberId],
    ["इंग्रजी नाव / English name", profile?.memberNameEnglish],
    ["मराठी नाव / Marathi name", profile?.memberNameMarathi],
    ["बाजार समिती / APMC", profile?.apmcName || profile?.apmcId],
    ["पद / Designation", profile?.role],
    ["मोबाईल क्रमांक / Mobile number", profile?.mobileNo2],
    ["पर्यायी मोबाईल / Alternate mobile", profile?.alternateMobileNo],
    ["ईमेल / Email", profile?.emailId],
  ];

  return (
    <OperatorDashboard activeSection="माझे प्रोफाइल">
      <Stack spacing={2.5} sx={{ maxWidth: 820 }}>
        <Typography component="h1" variant="h4">माझे प्रोफाइल</Typography>
        {!current && <CircularProgress size={28} aria-label="Loading profile" />}
        {current?.error && (
          <Alert severity="error" action={<Button color="inherit" onClick={() => {
            setResult(null);
            setAttempt((previous) => previous + 1);
          }}>Retry</Button>}>{current.error}</Alert>
        )}
        {current && !current.error && (
          <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3.5 } }}>
            <Stack direction="row" spacing={2} sx={{ alignItems: "center", mb: 3 }}>
              <Avatar sx={{ bgcolor: "#176b59", width: 48, height: 48 }}>
                {name?.slice(0, 1).toUpperCase()}
              </Avatar>
              <Box>
                <Typography variant="h5" component="h2">{name}</Typography>
                <Typography variant="body2" color="text.secondary">युजरनेम / Username · {username}</Typography>
              </Box>
            </Stack>
            {profile ? (
              <Box component="dl" sx={{
                display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" },
                columnGap: 3, rowGap: 2, m: 0,
              }}>
                {fields.map(([label, value]) => (
                  <Box key={label} sx={{ overflowWrap: "anywhere" }}>
                    <Typography component="dt" variant="body2" color="text.secondary">{label}</Typography>
                    <Typography component="dd" sx={{ m: 0, fontWeight: 600 }}>{value?.trim() || "—"}</Typography>
                  </Box>
                ))}
                <Box><Typography component="dt" color="text.secondary">Retirement status</Typography>
                  <Typography component="dd" sx={{ m: 0 }}><RetirementStatus member={profile} /></Typography></Box>
              </Box>
            ) : <Alert severity="info">या लॉगिनशी सभासद नोंद जोडलेली नाही. / This login has no linked member record.</Alert>}
          </Paper>
        )}
      </Stack>
    </OperatorDashboard>
  );
}
