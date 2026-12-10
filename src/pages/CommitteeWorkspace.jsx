import React, { useEffect, useRef, useState } from "react";
import { Alert, Button, LinearProgress } from "@mui/material";
import { useAuth } from "../auth/AuthContext";
import { authenticatedJsonRequest } from "./paymentCollectionsApi";
import RegistrationForm from "./Registrationform";
import Payment from "./Payment";
import OperatorDashboard from "./OperatorDashboard";
import MemberRegisterPage from "./MemberRegisterPage";
import PrintPaymentReceipt from "./PrintPaymentReceipt";

export default function CommitteeWorkspace({ section = "register" }) {
  const session = useRef();
  session.current = useAuth();
  const { auth } = session.current;
  const [committee, setCommittee] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const request = new AbortController();
    setCommittee(null);
    setError("");
    authenticatedJsonRequest("/api/v1/members/committee", { signal: request.signal }, session)
      .then((data) => { if (!request.signal.aborted) setCommittee(data); })
      .catch((err) => { if (!request.signal.aborted) setError(err.message); });
    return () => request.abort();
  }, [auth?.username, attempt]);
  if (committee && section === "members") return <MemberRegisterPage key={committee.apmcId} committee={committee} />;

  let content = <LinearProgress />;
  if (error) {
    content = <Alert severity="error" action={<Button onClick={() => setAttempt((v) => v + 1)}>पुन्हा प्रयत्न करा</Button>}>{error}</Alert>;
  } else if (committee) {
    switch (section) {
      case "payment":
        content = <Payment key={committee.apmcId} committee={committee} receiptPath="/committee/receipts" />;
        break;
      case "receipts":
        content = <PrintPaymentReceipt key={committee.apmcId} committee={committee} />;
        break;
      default:
        content = <RegistrationForm key={committee.apmcId} embedded committee={committee} />;
    }
  }
  return <OperatorDashboard fullWidth={section === "register"}>{content}</OperatorDashboard>;
}
