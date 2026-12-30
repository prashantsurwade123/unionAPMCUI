import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import LoginPage from "./Login";
import OperatorDashboard from "./OperatorDashboard";
import MemberProfilePage from "./MemberProfilePage";
import MembershipStatusReport from "./admin/MembershipStatusReport";
import AdminDataPage from "./admin/AdminDataPage";
import { adminPages } from "./admin/adminPages";
import { useAuth } from "../auth/AuthContext";

jest.mock("react-router-dom", () => {
  global.TextEncoder = require("util").TextEncoder;
  global.TextDecoder = require("util").TextDecoder;
  return jest.requireActual("react-router");
});
jest.mock("../auth/AuthContext", () => ({ useAuth: jest.fn() }));

beforeEach(() => {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches: false, media: query, onchange: null,
    addListener: jest.fn(), removeListener: jest.fn(),
    addEventListener: jest.fn(), removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
});

test.each([
  [["APMC_Operator"], undefined, "/operator/dashboard"],
  [["APMC_SPEC_Admin"], "/admin/dashboard", "/committee/register"],
  [["APMC_SPEC_Admin"], "/committee/payment", "/committee/payment"],
  [["APMC_SPEC_Admin"], "/committee/receipts", "/committee/receipts"],
  [["APMC_Admin"], undefined, "/admin/dashboard"],
  [["APMC_Operator"], "/admin/dashboard", "/operator/dashboard"],
  [["APMC_Admin"], "/payment", "/admin/dashboard"],
  [["APMC_Operator"], "/member-registration", "/member-registration"],
  [["APMC_Admin", "APMC_Operator"], undefined, "/admin/dashboard"],
])("login with %j and return path %s opens %s", async (roles, from, destination) => {
  const login = jest.fn().mockResolvedValue({ roles });
  useAuth.mockReturnValue({ login });
  const { container } = render(<MemoryRouter initialEntries={[{ pathname: "/login", state: from ? { from: { pathname: from } } : null }]}><Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path={destination} element={<div>Correct destination</div>} />
  </Routes></MemoryRouter>);
  fireEvent.change(container.querySelector('[name="username"]'), { target: { value: "test-user" } });
  fireEvent.change(container.querySelector('[name="password"]'), { target: { value: "test-password" } });
  fireEvent.submit(container.querySelector("form"));
  await waitFor(() => expect(screen.getByText("Correct destination")).toBeInTheDocument());
  expect(login).toHaveBeenCalledWith({ username: "test-user", password: "test-password" });
});

test("committee admins see both operator menu groups with committee routes", () => {
  useAuth.mockReturnValue({ auth: { username: "test-user", roles: ["APMC_SPEC_Admin"] }, logout: jest.fn() });
  render(<MemoryRouter initialEntries={["/committee/register"]}><OperatorDashboard><div>Committee workspace</div></OperatorDashboard></MemoryRouter>);
  expect(screen.getByRole("link", { name: "Member registration" })).toHaveAttribute("href", "/committee/register");
  expect(screen.getByRole("link", { name: "Member Register" })).toHaveAttribute("href", "/committee/members");
  fireEvent.click(screen.getByRole("button", { name: "Payment" }));
  expect(screen.getByRole("link", { name: "Payment Collection" })).toHaveAttribute("href", "/committee/payment");
  expect(screen.getByRole("link", { name: "Print Payment Receipt" })).toHaveAttribute("href", "/committee/receipts");
  expect(screen.queryByRole("button", { name: "Operator" })).not.toBeInTheDocument();
});

test.each([
  ["/operator/dashboard", ["APMC_Operator"], 2],
  ["/admin/dashboard", ["APMC_Admin"], 4],
  ["/operator/dashboard", ["APMC_Operator", "APMC_Admin"], 2],
])("%s displays the correct menus for %j", (path, roles, count) => {
  useAuth.mockReturnValue({ auth: { username: "test-user", roles }, logout: jest.fn() });
  const { container } = render(<MemoryRouter initialEntries={[path]}><OperatorDashboard /></MemoryRouter>);
  const sidebar = container.querySelector(".MuiDrawer-paper");
  const menus = sidebar.querySelectorAll(".MuiListItemButton-root");
  expect(menus).toHaveLength(count);
  if (path.startsWith("/operator/")) {
    fireEvent.click(screen.getByRole("button", { name: "Member" }));
    expect(screen.getByRole("link", { name: "Member registration" })).toHaveAttribute("href", "/member-registration");
    expect(screen.getByRole("link", { name: "Member Register" })).toHaveAttribute("href", "/operator/members");
    fireEvent.click(screen.getByRole("button", { name: "Payment" }));
    expect(screen.getByRole("link", { name: "Payment Collection" })).toHaveAttribute("href", "/payment");
    expect(screen.getByRole("link", { name: "Print Payment Receipt" })).toHaveAttribute("href", "/payment/receipts");
    expect(screen.queryByRole("link", { name: "Payment Register" })).not.toBeInTheDocument();
  } else {
    expect(screen.getByRole("button", { name: "Operator" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Member" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Payment" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Other" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reports" })).not.toBeInTheDocument();
  }
});


test.each([
  ["/admin/dashboard", "APMC_Admin", "/admin/print-payment-receipt"],
  ["/operator/dashboard", "APMC_Operator", "/payment/receipts"],
])("%s shows the requested metrics and switches collection months", async (path, role, receiptPath) => {
  useAuth.mockReturnValue({ auth: { username: "test-user", accessToken: "dashboard-token", roles: [role] }, logout: jest.fn() });
  const months = Array.from({ length: 12 }, (_, index) => ({
    month: `2026-${String(index + 1).padStart(2, "0")}-01`, amount: index >= 10 ? "150.25" : "0.00", receipts: index >= 10 ? 1 : 0,
  }));
  const originalFetch = global.fetch;
  global.fetch = jest.fn(async (url) => ({
    ok: true, status: 200, json: async () => url.endsWith("/dashboard") ? {
      totals: { employees: 4580, members: 2, committees: 3, receipts: 1, amount: "300.50", receivedThisMonth: "300.50" }, operators: 2, months,
      committees: [{ id: "a", name: "Market A", members: 2 }],
      receipts: [{ id: "12", date: "2026-12-01", mode: "Cash", members: 2, amount: "300.50" }],
    } : { displayName: "Admin" },
  }));
  try {
    render(<MemoryRouter initialEntries={[path]}><OperatorDashboard /></MemoryRouter>);
    expect(await screen.findByText("Market A")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /एकूण कर्मचारी/ })).toHaveTextContent("4,580");
    expect(screen.getByText("एकूण सभासद (चालू महिना)").parentElement.querySelector("strong")).toHaveTextContent(/^2$/);
    expect(screen.queryByText("बाजार समित्या")).not.toBeInTheDocument();
    expect(screen.queryByText("नोंदणीकृत ऑपरेटर")).not.toBeInTheDocument();
    expect(Boolean(screen.queryByText("या महिन्यात जमा"))).toBe(role === "APMC_Operator");
    if (role === "APMC_Operator") expect(screen.getByText("या महिन्यात जमा").parentElement).toHaveTextContent("₹300.50");
    expect(screen.getByRole("link", { name: "#12" })).toHaveAttribute("href", receiptPath + "?receiptId=12");
    const chart = screen.getByRole("group", { name: "वर्गणी कालावधीनुसार मासिक संकलन" });
    expect(chart.querySelectorAll("button")).toHaveLength(6);
    const november = screen.getByRole("button", { name: /नोव्हेंबर.*₹150\.25/ });
    fireEvent.click(november);
    expect(november).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/नोव्हेंबर.*1 पावती/).parentElement).toHaveTextContent("₹150.25");
    fireEvent.click(screen.getByRole("button", { name: "12 महिने" }));
    expect(chart.querySelectorAll("button")).toHaveLength(12);
    fireEvent.click(chart.querySelector("button"));
    expect(chart.querySelector("button")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("row", { name: /#12/ })).toHaveTextContent("₹300.50");
  } finally {
    global.fetch = originalFetch;
  }
});

test("Admin menu opens the member register from its group", () => {
  useAuth.mockReturnValue({ auth: { username: "admin", roles: ["APMC_Admin"] }, logout: jest.fn() });
  const originalFetch = global.fetch;
  global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => [] });
  try {
    render(<MemoryRouter initialEntries={["/admin/dashboard"]}><Routes>
      <Route path="/admin/dashboard" element={<OperatorDashboard />} />
      <Route path="/admin/members" element={<MembershipStatusReport overview />} />
    </Routes></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Member" }));
    fireEvent.click(screen.getByRole("link", { name: "Member Register (Edit/Delete)" }));
    expect(screen.getByRole("heading", { level: 1, name: "मेंबर रजिस्टर" })).toBeInTheDocument();
    expect(screen.getByText("सभासद पाहण्यासाठी बाजार समिती निवडा.")).toBeInTheDocument();
  } finally {
    global.fetch = originalFetch;
  }
});

test("dashboard greets the authenticated member by their registered name", async () => {
  const originalFetch = global.fetch;
  global.fetch = jest.fn().mockResolvedValue({
    status: 200, json: async () => ({ displayName: "चाचणी सभासद" }),
  });
  useAuth.mockReturnValue({ auth: { username: "9000000000", accessToken: "member-token" }, logout: jest.fn() });
  try {
    render(<MemoryRouter initialEntries={["/operator/dashboard"]}><OperatorDashboard /></MemoryRouter>);
    expect(await screen.findByText("नमस्कार, चाचणी सभासद")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /चाचणी सभासद/ })).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith("/api/v1/members/me", expect.objectContaining({
      headers: { Authorization: "Bearer member-token" },
    }));
  } finally {
    global.fetch = originalFetch;
  }
}, 20000);

test("My Profile opens the signed-in member's basic information", async () => {
  const originalFetch = global.fetch;
  global.fetch = jest.fn(async (path) => ({
    ok: true, status: 200,
    json: async () => path.endsWith("/profile")
      ? { memberId: "55", memberNameEnglish: "Sample Member", apmcName: "Pune", emailId: "sample@example.invalid" }
      : { displayName: "Sample Member" },
  }));
  useAuth.mockReturnValue({ auth: { username: "test-member", displayName: "Sample Member", accessToken: "member-token" },
    logout: jest.fn() });
  try {
    render(<MemoryRouter initialEntries={["/operator/dashboard"]}><Routes>
      <Route path="/operator/dashboard" element={<OperatorDashboard />} />
      <Route path="/operator/profile" element={<MemberProfilePage />} />
    </Routes></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: /Sample Member/ }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "माझे प्रोफाइल" }));
    expect(await screen.findByRole("heading", { name: "माझे प्रोफाइल" })).toBeInTheDocument();
    expect(await screen.findByText("sample@example.invalid")).toBeInTheDocument();
    expect(screen.getByText("Pune")).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith("/api/v1/members/me/profile", expect.objectContaining({
      headers: { Authorization: "Bearer member-token" },
    }));
  } finally {
    global.fetch = originalFetch;
  }
}, 20000);

test("Admin navigation shows the Operator, Member, and Payment groups", () => {
  useAuth.mockReturnValue({ auth: { username: "admin", roles: ["APMC_Admin"] }, logout: jest.fn() });
  render(<MemoryRouter initialEntries={["/admin/dashboard"]}><OperatorDashboard /></MemoryRouter>);
  for (const [group, items] of [
    ["Operator", ["Operator registration (Create operator)", "Operator register (Edit/Delete)"]],
    ["Member", ["Member registration (Add Employee)", "Member Register (Edit/Delete)"]],
    ["Payment", ["Payment Collection", "Print payment receipt"]],
  ]) {
    fireEvent.click(screen.getByRole("button", { name: group }));
    for (const item of items) {
      expect(screen.getByRole("link", { name: item })).toBeInTheDocument();
    }
  }
  expect(screen.queryByRole("link", { name: "Payment Register" })).not.toBeInTheDocument();
});

test("sample records support search, empty state, reset and details", () => {
  const page = adminPages[0];
  useAuth.mockReturnValue({ auth: { username: "admin", roles: ["APMC_Admin"] }, logout: jest.fn() });
  const { container } = render(<MemoryRouter initialEntries={["/admin/" + page.slug]}><AdminDataPage page={page} /></MemoryRouter>);
  const search = container.querySelector("input");
  fireEvent.change(search, { target: { value: "no-matching-record" } });
  expect(screen.queryByText(page.rows[0][0])).not.toBeInTheDocument();
  fireEvent.change(search, { target: { value: page.rows[0][0] } });
  expect(screen.getByText(page.rows[0][0])).toBeInTheDocument();
  expect(screen.queryByText(page.rows[1][0])).not.toBeInTheDocument();
  fireEvent.click(container.querySelector("tbody button"));
  expect(screen.getByRole("dialog")).toBeInTheDocument();
});
