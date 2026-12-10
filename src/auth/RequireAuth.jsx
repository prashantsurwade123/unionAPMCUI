import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { Box, Button, Container, Typography } from "@mui/material";

export default function RequireAuth({ children, allowedRole }) {
  const { auth, isOperator, isAdmin, isCommitteeAdmin } = useAuth();
  const location = useLocation();

  if (!auth) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if ((allowedRole === "APMC_Operator" && !isOperator) ||
      (allowedRole === "APMC_Admin" && !isAdmin) ||
      (allowedRole === "APMC_SPEC_Admin" && !isCommitteeAdmin)) {
    return (
      <Container sx={{ py: 8 }}>
        <Box sx={{ textAlign: "center" }}>
          <Typography variant="h5" gutterBottom>
            प्रवेश करण्यास परवानगी नाही
          </Typography>
          <Typography sx={{ mb: 3 }}>
            हे पृष्ठ पाहण्यासाठी {allowedRole} भूमिका असणे आवश्यक आहे.
          </Typography>
          <Button href="/" variant="contained" color="secondary">
            मुख्य पानावर जा
          </Button>
        </Box>
      </Container>
    );
  }

  return children;
}
