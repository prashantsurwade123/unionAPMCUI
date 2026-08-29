import React from "react";
import { Routes, Route } from "react-router-dom";
import { Box } from "@mui/material";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import FeatureCards from "./components/FeatureCards";
import NewsCirculars from "./components/NewsCirculars";
import Footer from "./components/Footer";
import LoginPage from "./pages/Login";
import RegistrationForm from "./pages/Registrationform";
import Payment from "./pages/Payment";
import RequireAuth from "./auth/RequireAuth";
import { useAuth } from "./auth/AuthContext";
import { useLocation } from "react-router-dom";
import OperatorDashboard from "./pages/OperatorDashboard";

function HomePage() {
  return (
    <>
      <Hero />
      <FeatureCards />
      <NewsCirculars />
    </>
  );
}

export default function App() {
  const { auth } = useAuth();
  const location = useLocation();
  const isOperatorArea =
    location.pathname.startsWith("/operator") ||
    location.pathname === "/member-registration" ||
    location.pathname === "/payment";
  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        bgcolor: auth ? "background.default" : "background.hero",
      }}
    >
      {!isOperatorArea && <Navbar />}
      <Box sx={{ flexGrow: 1 }}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/operator/dashboard" element={<RequireAuth allowedRole="APMC_Operator"><OperatorDashboard /></RequireAuth>} />
          <Route
            path="/member-registration"
            element={
              <RequireAuth allowedRole="APMC_Operator">
                <OperatorDashboard activeSection="कर्मचारी माहिती व्यवस्थापन">
                  <RegistrationForm embedded />
                </OperatorDashboard>
              </RequireAuth>
            }
          />
          <Route
            path="/payment"
            element={
              <RequireAuth allowedRole="APMC_Operator">
                <OperatorDashboard activeSection="सभासद व्यवस्थापन">
                  <Payment />
                </OperatorDashboard>
              </RequireAuth>
            }
          />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </Box>
      {!isOperatorArea && <Footer />}
    </Box>
  );
}
