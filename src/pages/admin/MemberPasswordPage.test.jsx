import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import MemberPasswordPage from "./MemberPasswordPage";
import { useAuth } from "../../auth/AuthContext";
jest.mock("../../auth/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("../OperatorDashboard", () => ({ children }) => <div>{children}</div>);
jest.mock("../../components/ApmcSelect", () => ({ value, onChange }) => (
  <select aria-label="APMC" value={value} onChange={onChange}>
    <option value="">Choose</option><option value="101">Pune</option>
  </select>
));
const originalFetch = global.fetch;
afterAll(() => { global.fetch = originalFetch; });
beforeEach(() => {
  useAuth.mockReturnValue({ auth: { accessToken: "admin-token" },
    refreshAccessToken: jest.fn().mockResolvedValue({ accessToken: "verified-admin-token" }) });
  global.fetch = jest.fn().mockResolvedValueOnce({
    ok: true, json: async () => [{ memberId: "55", memberNameEnglish: "Member One" }],
  });
});
async function fill(confirm = "new-password-value") {
  const result = render(<MemberPasswordPage />);
  const member = screen.getByRole("combobox", { name: /Member/ });
  expect(member).toBeDisabled();
  fireEvent.change(screen.getByRole("combobox", { name: "APMC" }), { target: { value: "101" } });
  fireEvent.change(member, { target: { value: "Member One" } });
  fireEvent.click(await screen.findByRole("option", { name: /Member One.*Unknown/ }));
  fireEvent.change(result.container.querySelector('[name="newPassword"]'), { target: { value: "new-password-value" } });
  fireEvent.change(result.container.querySelector('[name="confirmPassword"]'), { target: { value: confirm } });
  fireEvent.submit(result.container.querySelector("form"));
  return result;
}
test("mismatched confirmation does not submit a password reset", async () => {
  await fill("different-password");
  expect(global.fetch).toHaveBeenCalledTimes(1);
  expect(global.fetch).toHaveBeenCalledWith("/api/v1/payment-collections/members?apmcId=101", expect.anything());
  expect(screen.getAllByRole("alert")).toHaveLength(2);
});
test("sends the bearer token and clears password fields only after Keycloak success", async () => {
  global.fetch.mockResolvedValue({ ok: true, json: async () => ({ message: "Password updated in Keycloak." }) });
  const { container } = await fill();
  await waitFor(() => expect(screen.getByText("Password updated in Keycloak.")).toBeInTheDocument());
  expect(global.fetch).toHaveBeenCalledWith("/api/admin/members/reset-password", expect.objectContaining({ method: "POST", headers: expect.objectContaining({ Authorization: "Bearer verified-admin-token" }), body: JSON.stringify({ apmcId: "101", memberId: "55", password: "new-password-value" }) }));
  expect(container.querySelector('[name="newPassword"]')).toHaveValue("");
  expect(container.querySelector('[name="confirmPassword"]')).toHaveValue("");
});
test("backend rejection is displayed without a success message", async () => {
  global.fetch.mockResolvedValue({ ok: false, json: async () => ({ message: "Password policy rejected." }) });
  await fill(); await waitFor(() => expect(screen.getByText("Password policy rejected.")).toBeInTheDocument());
  expect(screen.queryByText("Password updated in Keycloak.")).not.toBeInTheDocument();
});
