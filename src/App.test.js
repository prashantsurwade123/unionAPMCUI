import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "./App";
import { useAuth } from "./auth/AuthContext";

jest.mock("react-router-dom", () => {
  global.TextEncoder = require("util").TextEncoder;
  global.TextDecoder = require("util").TextDecoder;
  return jest.requireActual("react-router");
});
jest.mock("./auth/AuthContext", () => ({ useAuth: jest.fn() }));

test.each(["/admin/committee-admins", "/operator/members", "/admin/dashboard"])(
  "a committee admin cannot enter %s", (path) => {
    useAuth.mockReturnValue({ auth: { roles: ["APMC_SPEC_Admin"] }, isCommitteeAdmin: true });
    render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
    expect(screen.getByText("प्रवेश करण्यास परवानगी नाही")).toBeInTheDocument();
  },
);

test("the committee payment route locks the committee and loads its employees", async () => {
  useAuth.mockReturnValue({ auth: { username: "employee", accessToken: "scoped" }, isCommitteeAdmin: true });
  const original = global.fetch;
  global.fetch = jest.fn(async (url) => ({ ok: true, json: async () => {
    if (url === "/api/v1/members/committee") return { apmcId: "dhadgaon", name: "Dhadgaon" };
    if (url === "/api/v1/payment-collections/members?apmcId=dhadgaon&eligibleOnly=true") return [];
    if (url === "/api/v1/payment-collections/members?apmcId=dhadgaon") {
      return [{ memberId: "42", memberNameEnglish: "Asha", apmcId: "dhadgaon", retirementStatus: "NOT_RETIRED" }];
    }
    throw new Error("Unexpected lookup " + url);
  } }));
  try {
    render(<MemoryRouter initialEntries={["/committee/payment"]}><App /></MemoryRouter>);
    expect(await screen.findByDisplayValue("Dhadgaon")).toBeDisabled();
    expect(global.fetch).toHaveBeenCalledWith("/api/v1/payment-collections/members?apmcId=dhadgaon&eligibleOnly=true", expect.anything());
    fireEvent.click(screen.getByRole("button", { name: "Member" }));
    expect(screen.getByRole("link", { name: "Member registration" })).toHaveAttribute("href", "/committee/register");
    fireEvent.click(screen.getByRole("link", { name: "Member Register" }));
    expect(await screen.findByRole("table", { name: "Member Register" })).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith("/api/v1/payment-collections/members?apmcId=dhadgaon", expect.anything());
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: /APMC ID|Retirement status/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Delete" })).toBeEnabled();
  } finally { global.fetch = original; }
});
