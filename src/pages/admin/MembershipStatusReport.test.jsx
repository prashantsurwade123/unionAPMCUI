import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import MembershipStatusReport from "./MembershipStatusReport";
import MemberRegisterPage from "../MemberRegisterPage";
import { useAuth } from "../../auth/AuthContext";

jest.mock("../../auth/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("../OperatorDashboard", () => ({ children }) => <div>{children}</div>);
jest.mock("../Registrationform", () => ({ memberToEdit, onUpdateSuccess, onCancel }) => (
  <div>
    <h2>Editing {memberToEdit.memberNameEnglish}</h2>
    <button onClick={onUpdateSuccess}>Save member</button>
    <button onClick={onCancel}>Cancel edit</button>
  </div>
));

const members = [
  { member_id: 7, username: "member.one", memberNameEnglish: "Asha Patil", apmcId: " Pune Market Committee ",
    role: "Clerk", doj: "2022-01-15", mobileNo2: "9000000001" },
  { member_id: 8, username: "member.two", memberNameEnglish: "Ravi Shah", apmcId: "nashik market committee", is_active: false },
];
const apmcs = [
  { apmc_id: 42, apmc_name: "Pune Market Committee", dist_name_mr: "पुणे" },
  { apmc_id: "APMC-99", apmc_name: "Nashik Market Committee", dist_name_mr: "नाशिक" },
];
const response = (data, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => data });

beforeEach(() => {
  useAuth.mockReturnValue({ auth: { accessToken: "test-token" }, refreshAccessToken: jest.fn() });
  global.fetch = jest.fn((url) => Promise.resolve(response(
    url === "/api/apmcs" ? apmcs : url.startsWith("/api/v1/members/activity-report?")
      ? { rows: url.includes("apmcId=42") ? members.slice(0, 1) : members, hasNext: false }
      : url === "/api/v1/members/7" ? members[0]
      : url.endsWith("?apmcId=42&orderByPost=true") ? [members[0]] : members,
  )));
});

async function selectPune() {
  const selector = screen.getByRole("combobox", { name: "बाजार समिती (APMC)" });
  await waitFor(() => expect(selector).toBeEnabled());
  fireEvent.keyDown(selector, { key: "ArrowDown" });
  fireEvent.click(await screen.findByRole("option", { name: "Pune Market Committee (पुणे) - 42" }));
}

test("shows retirement dates and filters the report before pagination", async () => {
  const sample = [
    { memberId: "1", name: "Asha", dor: "2025-01-31", retirementStatus: "RETIRED" },
    { memberId: "2", name: "Ravi", dor: "2040-05-31", retirementStatus: "NOT_RETIRED" },
    { memberId: "3", name: "Devi", dor: null, retirementStatus: "UNKNOWN" },
  ];
  global.fetch.mockImplementation(async (url) => url === "/api/apmcs" ? response(apmcs) :
    response({ rows: url.includes("retirementStatus=UNKNOWN") ? sample.slice(2) : sample, hasNext: false }));
  render(<MembershipStatusReport />);
  expect(await screen.findByText("31-Jan-2025")).toBeInTheDocument();
  expect(screen.getByText("Retired")).toBeInTheDocument();
  expect(screen.getByText("Not Retired")).toBeInTheDocument();
  expect(screen.getByText("Unknown")).toBeInTheDocument();
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Retirement status" }));
  fireEvent.click(screen.getByRole("option", { name: "Unknown" }));
  await waitFor(() => expect(screen.queryByText("Asha")).not.toBeInTheDocument());
  expect(await screen.findByText("Devi")).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith("/api/v1/members/activity-report?page=0&retirementStatus=UNKNOWN", expect.anything());
});

test("lists members across all committees and lets both post and committee narrow the report", async () => {
  global.fetch.mockImplementation(async (url) => {
    if (url === "/api/apmcs") return response(apmcs);
    if (url === "/api/v1/members/posts") return response([{ postId: 2, marathiName: "लिपिक" }]);
    return response({ rows: url.endsWith("page=0") ? members : [members[0]], hasNext: false });
  });

  render(<MembershipStatusReport postWise />);
  expect(await screen.findByText("Ravi Shah")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "पदनिहाय सभासद अहवाल" })).toBeInTheDocument();
  expect(screen.getAllByRole("columnheader").map((heading) => heading.textContent))
    .toEqual(["पद", "बाजार समिती", "सभासद क्रमांक", "नाव", "Retirement status"]);
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "पद" }));
  fireEvent.click(await screen.findByRole("option", { name: "लिपिक" }));
  expect(await screen.findByText("Asha Patil")).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith("/api/v1/members/post-wise-report?page=0&postId=2", expect.anything());
  await selectPune();
  expect(await screen.findByText("Asha Patil")).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith("/api/v1/members/post-wise-report?page=0&apmcId=42&postId=2", expect.anything());
});

test("shows member information in a read-only report", async () => {
  render(<MembershipStatusReport />);

  expect(await screen.findByText("Asha Patil")).toBeInTheDocument();
  expect(screen.getByText("Ravi Shah")).toBeInTheDocument();
  expect(screen.queryByText("एकूण सभासद")).not.toBeInTheDocument();
  expect(screen.queryByText("सक्रिय", { selector: "p" })).not.toBeInTheDocument();
  expect(screen.queryByText("निष्क्रिय", { selector: "p" })).not.toBeInTheDocument();
  expect(screen.getByRole("combobox", { name: "बाजार समिती (APMC)" })).toBeInTheDocument();
  expect(screen.getByRole("columnheader", { name: "नाव" })).toBeInTheDocument();
  expect(screen.getByRole("columnheader", { name: "बाजार समिती" })).toBeInTheDocument();
  expect(screen.getByRole("columnheader", { name: "सभासद क्रमांक" })).toBeInTheDocument();
  const row = within(screen.getByText("Asha Patil").closest("tr"));
  for (const value of ["7", "Clerk", "15 Jan 2022", "9000000001"]) {
    expect(row.getByRole("cell", { name: value })).toBeInTheDocument();
  }
  expect(row.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
  expect(row.queryByRole("button", { name: "हटवा" })).not.toBeInTheDocument();
  expect(screen.getByText("Asha Patil").closest("tr")).not.toHaveTextContent("सक्रिय");
  expect(screen.getByText("Ravi Shah").closest("tr")).not.toHaveTextContent("निष्क्रिय");
  expect(global.fetch).toHaveBeenCalledWith("/api/v1/members/activity-report?page=0", expect.objectContaining({
    headers: expect.objectContaining({ Authorization: "Bearer test-token" }),
  }));
});

test("filters the report to members from the selected market committee", async () => {
  render(<MembershipStatusReport />);

  expect(await screen.findByText("Asha Patil")).toBeInTheDocument();
  const selector = screen.getByRole("combobox", { name: "बाजार समिती (APMC)" });
  await waitFor(() => expect(selector).not.toBeDisabled());
  fireEvent.mouseDown(selector);
  fireEvent.click(await screen.findByRole("option", { name: "Pune Market Committee (पुणे) - 42" }));

  expect(await screen.findByText("Asha Patil")).toBeInTheDocument();
  expect(screen.queryByText("Ravi Shah")).not.toBeInTheDocument();
  expect(screen.getByText("दिसणारे सभासद: 1")).toBeInTheDocument();
});

test("changes report pages and starts a new APMC filter on page one", async () => {
  global.fetch.mockImplementation(async (url) => {
    if (url === "/api/apmcs") return response(apmcs);
    if (url === "/api/v1/members/activity-report?page=0") return response({ rows: [members[0]], hasNext: true });
    if (url === "/api/v1/members/activity-report?page=1") return response({ rows: [members[1]], hasNext: false });
    if (url === "/api/v1/members/activity-report?page=0&apmcId=42") return response({ rows: [members[0]], hasNext: false });
    throw new Error("Unexpected request");
  });
  render(<MembershipStatusReport />);
  fireEvent.click(await screen.findByRole("button", { name: "पुढील" }));
  expect(await screen.findByText("Ravi Shah")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "पुढील" })).toBeDisabled();
  await selectPune();
  expect(await screen.findByText("Asha Patil")).toBeInTheDocument();
  expect(screen.queryByText("Ravi Shah")).not.toBeInTheDocument();
});

test("opens full member details in the overview and refreshes its grid after save", async () => {
  render(<MembershipStatusReport overview />);
  expect(screen.queryByRole("combobox", { name: "Retirement status" })).not.toBeInTheDocument();
  await selectPune();
  const row = await screen.findByText("Asha Patil");
  fireEvent.click(within(row.closest("tr")).getByRole("button", { name: "Edit" }));
  expect(await screen.findByRole("heading", { name: "Editing Asha Patil" })).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Save member" }));
  await waitFor(() => expect(global.fetch.mock.calls.filter(([url]) => url.endsWith("?apmcId=42&orderByPost=true"))).toHaveLength(2));
  expect(await screen.findByText("सभासदाची माहिती यशस्वीरीत्या अद्ययावत झाली.")).toBeInTheDocument();
});

test("deletes the selected member after confirmation and refreshes the list", async () => {
  let deleted = false;
  global.fetch.mockImplementation((url, options) => {
    if (url === "/api/apmcs") return Promise.resolve(response(apmcs));
    if (options?.method === "DELETE") {
      deleted = true;
      return Promise.resolve(response(null, 204));
    }
    return Promise.resolve(response(deleted ? [] : [members[0]]));
  });
  render(<MembershipStatusReport overview />);
  await selectPune();

  const row = await screen.findByText("Asha Patil");
  fireEvent.click(within(row.closest("tr")).getByRole("button", { name: "हटवा" }));
  const dialog = screen.getByRole("dialog");
  fireEvent.click(within(dialog).getByRole("button", { name: "हटवा" }));

  await waitFor(() => expect(global.fetch).toHaveBeenCalledWith("/api/v1/members/7", expect.objectContaining({ method: "DELETE" })));
  await waitFor(() => expect(global.fetch.mock.calls.filter(([url]) => url.endsWith("?apmcId=42&orderByPost=true"))).toHaveLength(2));
  expect(await screen.findByText("सभासद नोंदी सापडल्या नाहीत.")).toBeInTheDocument();
  expect(screen.queryByText("Asha Patil")).not.toBeInTheDocument();
});

test("operator can edit and confirm deletion from the member register", async () => {
  useAuth.mockReturnValue({ auth: { accessToken: "operator-token", roles: ["APMC_Operator"] } });
  const member = { memberId: "7", memberNameEnglish: "Asha Patil", apmcId: "42" };
  let deleted = false;
  global.fetch.mockImplementation(async (url, options) => {
    if (url === "/api/apmcs") return response(apmcs);
    if (url === "/api/v1/payment-collections/members") return response(deleted ? [] : [member]);
    if (url !== "/api/v1/members/7") throw new Error("Unexpected request");
    if (options.method === "DELETE") {
      deleted = true;
      return response(null, 204);
    }
    return response(member);
  });
  render(<MemberRegisterPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
  expect(await screen.findByRole("heading", { name: "Editing Asha Patil" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Save member" }));
  fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
  const dialog = within(screen.getByRole("dialog"));
  expect(dialog.getByText(/Asha Patil/)).toBeInTheDocument();
  expect(deleted).toBe(false);
  fireEvent.click(dialog.getByRole("button", { name: "Delete" }));
  expect(await screen.findByText("No members found.")).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith("/api/v1/members/7", expect.objectContaining({
    method: "DELETE", headers: { Authorization: "Bearer operator-token" },
  }));
});

test("the overview lists only the selected APMC and loads the complete member before editing", async () => {
  global.fetch.mockImplementation((url) => {
    if (url === "/api/apmcs") return Promise.resolve(response(apmcs));
    if (url === "/api/v1/members/7") return Promise.resolve(response(members[0]));
    if (url === "/api/v1/payment-collections/members?apmcId=42&orderByPost=true") {
      return Promise.resolve(response([{ memberId: "7", memberNameEnglish: "Asha Patil", apmcId: "42", postName: "लिपिक" }]));
    }
    throw new Error("Unexpected request: " + url);
  });
  render(<MembershipStatusReport overview />);
  expect(screen.getByText("सभासद पाहण्यासाठी बाजार समिती निवडा.")).toBeInTheDocument();
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
  const selector = screen.getByRole("combobox", { name: "बाजार समिती (APMC)" });
  await waitFor(() => expect(selector).toBeEnabled());
  fireEvent.keyDown(selector, { key: "ArrowDown" });
  fireEvent.click(await screen.findByRole("option", { name: "Pune Market Committee (पुणे) - 42" }));
  const row = (await screen.findByText("Asha Patil")).closest("tr");
  expect(within(row).getByRole("cell", { name: "7" })).toBeInTheDocument();
  expect(screen.getByRole("columnheader", { name: "पद" })).toBeInTheDocument();
  expect(within(row).getByRole("cell", { name: "लिपिक" })).toBeInTheDocument();
  expect(screen.getByRole("columnheader", { name: "सभासद क्रमांक" })).toBeInTheDocument();
  expect(screen.queryByRole("columnheader", { name: "बाजार समिती" })).not.toBeInTheDocument();
  expect(screen.queryByText("Ravi Shah")).not.toBeInTheDocument();
  fireEvent.click(within(row).getByRole("button", { name: "Edit" }));
  expect(await screen.findByRole("heading", { name: "Editing Asha Patil" })).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith("/api/v1/members/7", expect.objectContaining({
    headers: { Authorization: "Bearer test-token" },
  }));
}, 15000);

test("Member Register toggles between regular and retired employees for the selected APMC", async () => {
  global.fetch.mockImplementation(async url => response(url === "/api/apmcs" ? apmcs : [
    { memberId: "7", memberNameEnglish: "Asha Patil", retirementStatus: "NOT_RETIRED" },
    { memberId: "8", memberNameEnglish: "Ravi Shah", retirementStatus: "RETIRED" },
    { memberId: "9", memberNameEnglish: "Priya", retirementStatus: "UNKNOWN" },
  ]));
  render(<MembershipStatusReport overview />);
  const toggle = screen.getByRole("checkbox", { name: "Show Retired Employee" });
  expect(toggle).not.toBeChecked();
  const selector = screen.getByRole("combobox", { name: /APMC/ });
  await waitFor(() => expect(selector).toBeEnabled());
  fireEvent.keyDown(selector, { key: "ArrowDown" });
  fireEvent.click(await screen.findByRole("option", { name: /Pune Market Committee/ }));
  expect(await screen.findByText("Asha Patil")).toBeInTheDocument();
  expect(screen.getByRole("columnheader", { name: "Retirement Date" })).toBeInTheDocument();
  expect(screen.queryByText("Not Retired")).not.toBeInTheDocument();
  expect(screen.queryByText("Ravi Shah")).not.toBeInTheDocument();
  fireEvent.click(toggle);
  expect(screen.getByRole("columnheader", { name: "Retirement status" })).toBeInTheDocument();
  expect(screen.getByText("Ravi Shah")).toBeInTheDocument();
  expect(screen.getByText("Retired")).toBeInTheDocument();
  expect(screen.queryByText("Asha Patil")).not.toBeInTheDocument();
  expect(screen.queryByText("Priya")).not.toBeInTheDocument();
  fireEvent.click(toggle);
  expect(screen.getByText("Asha Patil")).toBeInTheDocument();
  expect(screen.queryByText("Ravi Shah")).not.toBeInTheDocument();
});
