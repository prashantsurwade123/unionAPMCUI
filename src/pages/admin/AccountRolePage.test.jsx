import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import AccountRolePage, { roleLabels } from "./AccountRolePage";
import { useAuth } from "../../auth/AuthContext";
jest.mock("../../auth/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("../OperatorDashboard", () => ({ children }) => <div>{children}</div>);
const originalFetch = global.fetch;
afterAll(() => { global.fetch = originalFetch; });
beforeEach(() => {
  useAuth.mockReturnValue({ refreshAccessToken: jest.fn().mockResolvedValue({ accessToken: "admin-token" }) });
  global.fetch = jest.fn();
});
const account = { username: "member.one", name: "Test Member", roles: ["APMC_Operator"] };
async function lookup() {
  const result = render(<AccountRolePage />);
  const input = result.container.querySelector('[name="accountUsername"]');
  fireEvent.change(input, { target: { value: "member.one" } });
  fireEvent.submit(input.closest("form"));
  await screen.findByText("Test Member");
  return result;
}
async function chooseAdminAndSave(container) {
  fireEvent.mouseDown(screen.getByRole("combobox"));
  fireEvent.click(await screen.findByRole("option", { name: roleLabels.APMC_Admin }));
  fireEvent.submit(container.querySelectorAll("form")[1]);
}
test("looks up real account, then sends the chosen role and original roles", async () => {
  global.fetch.mockResolvedValueOnce({ ok: true, json: async () => account }).mockResolvedValueOnce({ ok: true, json: async () => ({ roles: ["APMC_Admin"] }) });
  const { container } = await lookup();
  expect(global.fetch.mock.calls[0][0]).toBe("/api/admin/accounts/lookup?username=member.one");
  await chooseAdminAndSave(container);
  await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));
  expect(global.fetch.mock.calls[1]).toEqual(["/api/admin/accounts/role", expect.objectContaining({ method: "PUT", body: JSON.stringify({ username: "member.one", role: "APMC_Admin", expectedRoles: ["APMC_Operator"] }), headers: expect.objectContaining({ Authorization: "Bearer admin-token" }) })]);
  await waitFor(() => expect(container.querySelectorAll('input[name="accountRole"]')[0]).toHaveValue("APMC_Admin"));
});
test("changing username clears the loaded account to prevent updating the wrong user", async () => {
  global.fetch.mockResolvedValue({ ok: true, json: async () => account });
  const { container } = await lookup();
  fireEvent.change(container.querySelector('[name="accountUsername"]'), { target: { value: "another.member" } });
  expect(screen.queryByText("Test Member")).not.toBeInTheDocument();
  expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
});
test("failed update displays the server error and requires a fresh lookup", async () => {
  global.fetch.mockResolvedValueOnce({ ok: true, json: async () => account }).mockResolvedValueOnce({ ok: false, json: async () => ({ message: "Role has changed. Look up again." }) });
  const { container } = await lookup();
  await chooseAdminAndSave(container);
  await screen.findByText("Role has changed. Look up again.");
  expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
});
