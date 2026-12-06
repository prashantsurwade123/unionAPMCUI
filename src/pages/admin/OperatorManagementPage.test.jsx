import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { useAuth } from "../../auth/AuthContext";
import OperatorManagementPage from "./OperatorManagementPage";

jest.mock("../../auth/AuthContext", () => ({ useAuth: jest.fn() }));

test("lists operator contact details, edits the email, and confirms deletion", async () => {
  useAuth.mockReturnValue({ auth: { accessToken: "admin-token" } });
  const previousFetch = global.fetch;
  let rows = [{ englishName: "Asha Patil", marathiName: "आशा पाटील", mobileNumber: "9876501234", email: "old@example.test" }];
  global.fetch = jest.fn(async (_url, request) => {
    if (request.method === "PUT") rows = [JSON.parse(request.body)];
    if (request.method === "DELETE") rows = [];
    return { ok: true, json: async () => request.method === "DELETE" ? { deleted: true } : rows };
  });
  try {
    render(<OperatorManagementPage />);
    expect(await screen.findByRole("cell", { name: "9876501234" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "old@example.test" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "पासवर्ड बदला" }));
    const reset = within(screen.getByRole("dialog"));
    fireEvent.change(reset.getByLabelText(/^नवीन पासवर्ड\s*\*?$/), { target: { value: "Example!Password7" } });
    fireEvent.change(reset.getByLabelText(/नवीन पासवर्ड पुन्हा द्या/), { target: { value: "Example!Password7" } });
    fireEvent.click(reset.getByRole("button", { name: "पासवर्ड जतन करा" }));
    expect(await screen.findByText("ऑपरेटरचा पासवर्ड बदलला.")).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith("/api/admin/operators/9876501234/reset-password", expect.objectContaining({
      method: "POST", body: JSON.stringify({ password: "Example!Password7" }),
    }));
    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    let dialog = within(screen.getByRole("dialog"));
    fireEvent.change(dialog.getByLabelText("ईमेल", { exact: false }), { target: { value: "new@example.test" } });
    fireEvent.click(dialog.getByRole("button", { name: "बदल जतन करा" }));
    expect(await screen.findByRole("cell", { name: "new@example.test" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "हटवा" }));
    dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText(/Keycloak/)).toBeInTheDocument();
    fireEvent.click(dialog.getByRole("button", { name: "खाते हटवा" }));
    expect(await screen.findByText("ऑपरेटर नोंदी सापडल्या नाहीत.")).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith("/api/admin/operators/9876501234", expect.objectContaining({
      method: "DELETE", headers: { Authorization: "Bearer admin-token" },
    }));
  } finally {
    global.fetch = previousFetch;
  }
});
