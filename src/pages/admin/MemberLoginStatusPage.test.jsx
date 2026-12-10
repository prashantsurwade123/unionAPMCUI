import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import MemberLoginStatusPage from "./MemberLoginStatusPage";
import { useAuth } from "../../auth/AuthContext";

jest.mock("../OperatorDashboard", () => ({ children }) => children);
jest.mock("../../auth/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("../../components/ApmcSelect", () => ({ value, onChange }) => (
  <select aria-label="APMC" value={value} onChange={onChange}>
    <option value="">Choose</option><option value="101">Pune</option>
  </select>
));

test("selects an APMC member and displays the confirmed login change", async () => {
  const originalFetch = global.fetch;
  useAuth.mockReturnValue({ auth: { accessToken: "admin-token" } });
  global.fetch = jest.fn(async (path, options) => ({
    ok: true,
    json: async () => path.includes("/payment-collections/")
      ? [{ memberId: "55", memberNameEnglish: "Asha Patil" }]
      : { username: "member.one", enabled: options.method !== "PUT" },
  }));
  try {
    render(<MemberLoginStatusPage />);
    const member = screen.getByRole("combobox", { name: /Member/ });
    expect(member).toBeDisabled();
    fireEvent.change(screen.getByRole("combobox", { name: "APMC" }), { target: { value: "101" } });
    fireEvent.change(member, { target: { value: "Asha" } });
    fireEvent.click(await screen.findByRole("option", { name: /Asha Patil.*Unknown/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Disable login" }));
    expect(await screen.findByRole("button", { name: "Enable login" })).toBeInTheDocument();
    expect(screen.getByText("Login disabled in Keycloak.")).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith("/api/admin/member-logins/55?apmcId=101",
      expect.objectContaining({ method: "PUT", body: JSON.stringify({ enabled: false, expectedEnabled: true }) }));
  } finally {
    global.fetch = originalFetch;
  }
}, 15000);
