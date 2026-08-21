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
  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        bgcolor: auth ? "background.default" : "background.hero",
      }}
    >
      <Navbar />
      <Box sx={{ flexGrow: 1 }}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/member-registration"
            element={
              <RequireAuth allowedRole="APMC_Operator">
                <RegistrationForm />
              </RequireAuth>
            }
          />
          <Route
            path="/payment"
            element={
              <RequireAuth allowedRole="APMC_Operator">
                <Payment />
              </RequireAuth>
            }
          />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </Box>
      <Footer />
    </Box>
  );
}
