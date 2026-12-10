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
import MemberProfilePage from "./pages/MemberProfilePage";
import MemberRegisterPage from "./pages/MemberRegisterPage";
import PrintPaymentReceipt from "./pages/PrintPaymentReceipt";
import RequireAuth from "./auth/RequireAuth";
import { useAuth } from "./auth/AuthContext";
import { useLocation } from "react-router-dom";
import OperatorDashboard from "./pages/OperatorDashboard";
import AccountRolePage from "./pages/admin/AccountRolePage";
import MemberPasswordPage from "./pages/admin/MemberPasswordPage";
import MemberLoginStatusPage from "./pages/admin/MemberLoginStatusPage";
import AdminDataPage from "./pages/admin/AdminDataPage";
import PostFeesPage from "./pages/admin/PostFeesPage";
import MembershipStatusReport from "./pages/admin/MembershipStatusReport";
import OperatorRegistrationPage from "./pages/admin/OperatorRegistrationPage";
import OperatorManagementPage from "./pages/admin/OperatorManagementPage";
import CommitteeAdminAssignment from "./pages/admin/CommitteeAdminAssignment";
import CommitteeWorkspace from "./pages/CommitteeWorkspace";
import { adminPages } from "./pages/admin/adminPages";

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
    location.pathname.startsWith("/committee/") ||
    location.pathname.startsWith("/admin/") ||
    location.pathname === "/member-registration" ||
    location.pathname === "/payment" || location.pathname === "/payment/receipts";
  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        bgcolor: auth ? "background.default" : "background.hero",
      }}
    >
      <Box component="a" href="#main-content" sx={{ position: "fixed", top: -100, left: 16, zIndex: 2000, p: 2, bgcolor: "white", color: "primary.main", "&:focus": { top: 12 } }}>Skip to content</Box>
      {!isOperatorArea && <Navbar />}
      <Box id="main-content" tabIndex={-1} sx={{ flexGrow: 1, minWidth: 0 }}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin/committee-admins" element={<RequireAuth allowedRole="APMC_Admin"><OperatorDashboard><CommitteeAdminAssignment /></OperatorDashboard></RequireAuth>} />
          <Route path="/committee/register" element={<RequireAuth allowedRole="APMC_SPEC_Admin"><CommitteeWorkspace /></RequireAuth>} />
          <Route path="/committee/members" element={<RequireAuth allowedRole="APMC_SPEC_Admin"><CommitteeWorkspace section="members" /></RequireAuth>} />
          <Route path="/committee/payment" element={<RequireAuth allowedRole="APMC_SPEC_Admin"><CommitteeWorkspace section="payment" /></RequireAuth>} />
          <Route path="/committee/receipts" element={<RequireAuth allowedRole="APMC_SPEC_Admin"><CommitteeWorkspace section="receipts" /></RequireAuth>} />
          <Route path="/committee/profile" element={<RequireAuth allowedRole="APMC_SPEC_Admin"><MemberProfilePage /></RequireAuth>} />
          <Route path="/admin/dashboard" element={<RequireAuth allowedRole="APMC_Admin"><OperatorDashboard /></RequireAuth>} />
          <Route path="/admin/post-fees" element={<RequireAuth allowedRole="APMC_Admin"><OperatorDashboard activeSection="Post-wise monthly fees"><PostFeesPage /></OperatorDashboard></RequireAuth>} />
          <Route path="/admin/profile" element={<RequireAuth allowedRole="APMC_Admin"><MemberProfilePage /></RequireAuth>} />
          <Route path="/admin/account-role" element={<RequireAuth allowedRole="APMC_Admin"><AccountRolePage /></RequireAuth>} />
          <Route path="/admin/member-password" element={<RequireAuth allowedRole="APMC_Admin"><MemberPasswordPage /></RequireAuth>} />
          <Route path="/admin/account-status" element={<RequireAuth allowedRole="APMC_Admin"><MemberLoginStatusPage /></RequireAuth>} />
          <Route path="/admin/operator-registration" element={<RequireAuth allowedRole="APMC_Admin"><OperatorDashboard activeSection="Operator registration"><OperatorRegistrationPage /></OperatorDashboard></RequireAuth>} />
          <Route path="/admin/users" element={<RequireAuth allowedRole="APMC_Admin"><OperatorDashboard activeSection="Operator register (Edit/Delete)"><OperatorManagementPage /></OperatorDashboard></RequireAuth>} />
          <Route path="/admin/member-registration" element={<RequireAuth allowedRole="APMC_Admin"><OperatorDashboard activeSection="Member registration" fullWidth><RegistrationForm embedded /></OperatorDashboard></RequireAuth>} />
          <Route path="/admin/payment-collection" element={<RequireAuth allowedRole="APMC_Admin"><OperatorDashboard activeSection="Payment Collection"><Payment receiptPath="/admin/print-payment-receipt" /></OperatorDashboard></RequireAuth>} />
          <Route path="/admin/print-payment-receipt" element={<RequireAuth allowedRole="APMC_Admin"><OperatorDashboard activeSection="पावती प्रिंट"><PrintPaymentReceipt /></OperatorDashboard></RequireAuth>} />
          <Route path="/payment/receipts" element={<RequireAuth allowedRole="APMC_Operator"><OperatorDashboard activeSection="पावती प्रिंट"><PrintPaymentReceipt /></OperatorDashboard></RequireAuth>} />
          <Route path="/admin/membership-status" element={<RequireAuth allowedRole="APMC_Admin"><MembershipStatusReport /></RequireAuth>} />
          <Route path="/admin/post-wise-members" element={<RequireAuth allowedRole="APMC_Admin"><MembershipStatusReport key="post-wise-members" postWise /></RequireAuth>} />
          <Route path="/admin/members" element={<RequireAuth allowedRole="APMC_Admin"><MembershipStatusReport overview /></RequireAuth>} />
          <Route path="/admin/pending-payments" element={<RequireAuth allowedRole="APMC_Admin"><MembershipStatusReport key="pending-collections" pending /></RequireAuth>} />
          <Route path="/admin/retirement-review" element={<RequireAuth allowedRole="APMC_Admin"><MembershipStatusReport key="retirement-review" retirementReview /></RequireAuth>} />
          {adminPages.filter((page) => !["membership-status", "pending-payments"].includes(page.slug)).map((page) => <Route key={page.slug} path={"/admin/" + page.slug} element={<RequireAuth allowedRole="APMC_Admin"><AdminDataPage key={page.slug} page={page} /></RequireAuth>} />)}
          <Route path="/operator/dashboard" element={<RequireAuth allowedRole="APMC_Operator"><OperatorDashboard /></RequireAuth>} />
          <Route path="/operator/profile" element={<RequireAuth allowedRole="APMC_Operator"><MemberProfilePage /></RequireAuth>} />
          <Route path="/operator/members" element={<RequireAuth allowedRole="APMC_Operator"><MemberRegisterPage /></RequireAuth>} />
          <Route path="/operator/payments" element={<RequireAuth allowedRole="APMC_Operator"><OperatorDashboard activeSection="Payment Register"><PrintPaymentReceipt register /></OperatorDashboard></RequireAuth>} />
          <Route
            path="/member-registration"
            element={
              <RequireAuth allowedRole="APMC_Operator">
                <OperatorDashboard activeSection="Member registration" fullWidth>
                  <RegistrationForm embedded />
                </OperatorDashboard>
              </RequireAuth>
            }
          />
          <Route
            path="/payment"
            element={
              <RequireAuth allowedRole="APMC_Operator">
                <OperatorDashboard activeSection="Payment Collection">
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
