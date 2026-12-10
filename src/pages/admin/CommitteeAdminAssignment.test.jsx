import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import CommitteeAdminAssignment from "./CommitteeAdminAssignment";

jest.mock("../../auth/AuthContext", () => ({ useAuth: () => ({ auth: { accessToken: "main" } }) }));

test("assigns without a dialog, shows feedback, and allows unassignment", async () => {
  const original = global.fetch;
  global.fetch = jest.fn(async (url) => ({ ok: true, json: async () => {
    if (url === "/api/apmcs") return [{ apmc_id: "alpha", apmc_name: "Alpha", dist_name_mr: "District" }];
    if (url.endsWith("members?apmcId=alpha")) return [
      { memberId: "27", memberNameEnglish: "Asha", postName: "Clerk", retirementStatus: "NOT_RETIRED" },
      { memberId: "28", memberNameEnglish: "Ravi", postName: "Clerk", retirementStatus: "RETIRED" },
      { memberId: "29", memberNameEnglish: "Devi", postName: "Clerk", retirementStatus: "UNKNOWN", committeeAdminAssigned: true },
    ];
    if (url.endsWith("/assign")) return { username: "9876543210", mobileNumber: "9876543210", accountCreated: true, assigned: true };
    if (url.endsWith("/unassign")) return { assigned: false };
    throw new Error("Unexpected request");
  } }));
  try {
    render(<CommitteeAdminAssignment />);
    const selector = await screen.findByRole("combobox");
    await waitFor(() => expect(selector).toBeEnabled());
    fireEvent.mouseDown(selector);
    fireEvent.click(await screen.findByRole("option", { name: /Alpha/ }));
    expect(await screen.findByText("Asha")).toBeInTheDocument();
    expect(screen.queryByText("Ravi")).not.toBeInTheDocument();
    expect(within(screen.getByText("Devi").closest("tr")).getByRole("button", { name: /Unassign Role/ })).toBeEnabled();
    const asha = within(screen.getByText("Asha").closest("tr"));
    fireEvent.click(asha.getByRole("button", { name: "भूमिका द्या" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(await screen.findByText(/Sign in with mobile number 9876543210 as the username and initial password/)).toBeInTheDocument();
    expect(asha.queryByRole("button", { name: "भूमिका द्या" })).not.toBeInTheDocument();
    const [url, request] = global.fetch.mock.calls.at(-1);
    expect(url).toBe("/api/admin/committee-admins/assign");
    expect(JSON.parse(request.body)).toEqual({ memberId: "27", apmcId: "alpha" });
    fireEvent.click(asha.getByRole("button", { name: /Unassign Role/ }));
    expect(await asha.findByRole("button", { name: "भूमिका द्या" })).toBeEnabled();
    expect(global.fetch.mock.calls.at(-1)).toEqual([
      "/api/admin/committee-admins/unassign",
      expect.objectContaining({ method: "DELETE", body: JSON.stringify({ memberId: "27", apmcId: "alpha" }) }),
    ]);
  } finally { global.fetch = original; }
});
