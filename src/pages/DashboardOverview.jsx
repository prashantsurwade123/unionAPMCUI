import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Alert, Button, Skeleton } from "@mui/material";
import AddRounded from "@mui/icons-material/AddRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import GroupsRounded from "@mui/icons-material/GroupsRounded";
import HowToRegRounded from "@mui/icons-material/HowToRegRounded";
import ReceiptLongRounded from "@mui/icons-material/ReceiptLongRounded";
import PaymentsRounded from "@mui/icons-material/PaymentsRounded";
import RefreshRounded from "@mui/icons-material/RefreshRounded";
import { useAuth } from "../auth/AuthContext";
import { authenticatedJsonRequest } from "./paymentCollectionsApi";
import "./DashboardOverview.css";

const numbers = new Intl.NumberFormat("en-IN");
const monthLabel = new Intl.DateTimeFormat("mr-IN", { month: "short", timeZone: "UTC" });
const fullMonth = new Intl.DateTimeFormat("mr-IN", { month: "long", year: "numeric", timeZone: "UTC" });
const calendarDate = new Intl.DateTimeFormat("mr-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const paymentModes = { Cash: "रोख", Cheque: "धनादेश", Online: "ऑनलाइन" };

function rupees(value) {
  const [whole, fraction = ""] = String(value).split(".");
  return "₹" + numbers.format(window.BigInt(whole)) + (Number(fraction) ? "." + fraction.padEnd(2, "0") : "");
}

function Metric({ icon: Icon, label, value, tone, to }) {
  const content = <><span className={'dash-icon ' + tone}><Icon fontSize="small" /></span>
    <span className="dash-metric-text"><span>{label}</span><strong>{value}</strong></span></>;
  return to ? <Link to={to} className="dash-metric">{content}</Link> : <div className="dash-metric">{content}</div>;
}

function CollectionsChart({ months }) {
  const [range, setRange] = useState(6);
  const [selected, setSelected] = useState(null);
  const series = months.slice(-range);
  const active = series.find((row) => row.month === selected) || series[series.length - 1];
  const peak = Math.max(0, ...series.map((row) => Number(row.amount)));
  return <section className="dash-panel">
    <div className="dash-section-head"><h2>मासिक वर्गणी संकलन</h2><div className="dash-range" aria-label="कालावधी">
      {[6, 12].map((n) => <button type="button" key={n} aria-pressed={range === n}
        onClick={() => setRange(n)}>{n} महिने</button>)}
    </div></div>
    <p className="dash-subtitle">भरलेली वर्गणी संबंधित महिन्यांमध्ये विभागून दाखवली आहे.</p>
    {active && <div className="dash-chart-readout" aria-live="polite">
      <strong>{rupees(active.amount)}</strong><span>{fullMonth.format(new Date(active.month))} · {numbers.format(active.receipts)} {active.receipts === 1 ? "पावती" : "पावत्या"}</span>
    </div>}
    {peak > 0 ? <div className="dash-chart" role="group" aria-label="वर्गणी कालावधीनुसार मासिक संकलन">
      {series.map((row) => {
        const label = fullMonth.format(new Date(row.month)) + " · " + rupees(row.amount);
        return <button type="button" key={row.month} aria-label={label} title={label} aria-pressed={row.month === active.month}
          onClick={() => setSelected(row.month)} className="dash-bar">
          <span className="dash-track"><span style={{ height: (Number(row.amount) / peak * 100) + "%" }} /></span>
          <span className="dash-month">{monthLabel.format(new Date(row.month))}</span>
        </button>;
      })}
    </div> : <p className="dash-empty">या कालावधीत वर्गणी जमा झालेली नाही.</p>}
  </section>;
}

export default function DashboardOverview({ adminView, userName }) {
  const auth = useAuth();
  const session = useRef(auth);
  session.current = auth;
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const username = auth.auth?.username;
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    setData(null);
    authenticatedJsonRequest("/api/v1/members/dashboard", { signal: controller.signal }, session)
      .then((result) => {
        if (!Number.isInteger(result.totals?.employees) || !Number.isInteger(result.totals?.members)
          || !Array.isArray(result.months) || !Array.isArray(result.committees) || !Array.isArray(result.receipts)) {
          throw new Error("Invalid dashboard response");
        }
        if (!controller.signal.aborted) setData(result);
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt, username, adminView]);
  const receiptPath = adminView ? "/admin/print-payment-receipt" : "/payment/receipts";
  return <div className="union-dashboard">
    <header className="dash-heading"><div><h1>नमस्कार, {userName}</h1>
      <p>सभासद आणि वर्गणी संकलनाचा आढावा</p></div>
      <button className="dash-refresh" type="button" disabled={loading} onClick={() => setAttempt((n) => n + 1)}>
        <RefreshRounded fontSize="small" /> अद्ययावत करा</button>
    </header>
    {loading && <div aria-busy="true" aria-label="डॅशबोर्ड लोड होत आहे"><Skeleton variant="rounded" height={180} />
      <Skeleton variant="rounded" height={255} sx={{ mt: 2 }} /></div>}
    {error && <Alert severity="error" action={<Button color="inherit" onClick={() => setAttempt((n) => n + 1)}>पुन्हा प्रयत्न करा</Button>}>
      डॅशबोर्डची माहिती मिळाली नाही.</Alert>}
    {data && <>
      <div className="dash-summary">
        <section className="dash-collection">
          <h2><PaymentsRounded fontSize="small" /> एकूण जमा वर्गणी</h2>
          <strong>{rupees(data.totals.amount)}</strong>
          <Link to={adminView ? "/admin/payment-collection" : "/payment"}><AddRounded fontSize="small" /> वर्गणी नोंद करा</Link>
        </section>
        <div className="dash-metrics">
          <Metric icon={GroupsRounded} tone="jade" label="एकूण कर्मचारी" value={numbers.format(data.totals.employees)}
            to={adminView ? "/admin/members" : "/operator/members"} />
          <Metric icon={HowToRegRounded} tone="jade" label="एकूण सभासद (चालू महिना)" value={numbers.format(data.totals.members)} />
          <Metric icon={GroupsRounded} tone="blue" label="सेवानिवृत्त कर्मचारी" value={numbers.format(data.totals.retired ?? 0)} />
          <Metric icon={GroupsRounded} tone="purple" label="निवृत्ती स्थिती अज्ञात" value={numbers.format(data.totals.unknownRetirement ?? 0)}
            to={adminView ? "/admin/retirement-review" : undefined} />
          <Metric icon={PaymentsRounded} tone="jade" label="वर्गणीसाठी पात्र कर्मचारी" value={numbers.format(data.totals.collectionEligible ?? 0)} />
          <Metric icon={ReceiptLongRounded} tone="blue" label="जमा पावत्या" value={numbers.format(data.totals.receipts)} to={receiptPath} />
          {!adminView && <Metric icon={PaymentsRounded} tone="purple" label="या महिन्यात जमा"
            value={rupees(data.totals.receivedThisMonth ?? data.months.at(-1)?.amount ?? "0")} />}
        </div>
      </div>
      <div className="dash-insights">
        <CollectionsChart months={data.months} />
        <section className="dash-panel"><div className="dash-section-head"><h2>समितीनिहाय सभासद</h2></div>
          <p className="dash-subtitle">चालू महिन्यात सर्वाधिक सभासद असलेल्या पाच समित्या</p>
          {data.committees.length ? <ol className="dash-ranking">{data.committees.map((row) => (
            <li key={row.id}><div><span>{row.name}</span><strong>{numbers.format(row.members)}</strong></div>
              <div className="dash-rank-track"><span style={{ width: (row.members / data.committees[0].members * 100) + "%" }} /></div>
            </li>))}</ol> : <p className="dash-empty">चालू महिन्यासाठी समितीनिहाय सभासद नोंदी उपलब्ध नाहीत.</p>}
        </section>
      </div>
      <section className="dash-panel dash-receipts"><div className="dash-section-head"><h2>अलीकडील पावत्या</h2>
        <Link to={receiptPath}>सर्व पावत्या <ArrowForwardRounded fontSize="small" /></Link></div>
        {data.receipts.length ? <div className="dash-scroll"><table><thead><tr>
          <th>पावती क्रमांक</th><th>दिनांक</th><th>सभासद संख्या</th><th>भरणा पद्धत</th><th>जमा रक्कम</th>
        </tr></thead><tbody>{data.receipts.map((row) => <tr key={row.id}>
          <td><Link to={receiptPath + "?receiptId=" + encodeURIComponent(row.id)}>#{row.id}</Link></td>
          <td>{calendarDate.format(new Date(row.date))}</td><td>{numbers.format(row.members)}</td>
          <td>{paymentModes[row.mode] || row.mode}</td><td>{rupees(row.amount)}</td>
        </tr>)}</tbody></table></div> : <p className="dash-empty">अद्याप पावती नोंदवलेली नाही.</p>}
      </section>
    </>}
  </div>;
}
