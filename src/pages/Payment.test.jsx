import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Payment from "./Payment";
import { useAuth } from "../auth/AuthContext";

jest.mock("react-router-dom", () => ({ useSearchParams: jest.fn() }));
jest.mock("../auth/AuthContext", () => ({ useAuth: jest.fn() }));

const originalFetch = global.fetch;
afterEach(() => {
  jest.restoreAllMocks();
  global.fetch = originalFetch;
});

test("keeps individual periods independent of the shared months and saves the amounts on one receipt", async () => {
  useAuth.mockReturnValue({ auth: { accessToken: "test-token" } });
  const members = [{ memberId: "1", memberNameEnglish: "Asha", monthlyFee: 100 },
    { memberId: "2", memberNameEnglish: "Ravi", monthlyFee: 200 }];
  global.fetch = jest.fn(async (url, options) => ({
    ok: true, json: async () => options.method === "POST" ? { receiptId: "55", totalAmount: "675.00", memberCount: 2 } : members,
  }));
  render(<Payment committee={{ apmcId: "101", name: "Pune" }} />);
  fireEvent.click(await screen.findByRole("checkbox", { name: "Select all listed members" }));
  const changeRavi = () => fireEvent.click(screen.getByRole("button", { name: "Change period for Ravi (2)" }));
  const amount = (name) => screen.getByRole("textbox", { name: "Amount for " + name });
  const pick = async (field, month) => {
    fireEvent.click(screen.getByRole("button", { name: "Choose " + field }));
    fireEvent.click(await screen.findByRole("radio", { name: month }));
    await waitFor(() => expect(screen.queryByRole("radio", { name: month })).not.toBeInTheDocument());
  };
  await pick("from month", "January");
  await pick("to month", "January");
  changeRavi();
  await pick("employee from month", "February");
  expect(screen.getByRole("button", { name: "Apply period" })).toBeDisabled();
  await pick("employee to month", "March");
  fireEvent.click(screen.getByRole("button", { name: "Apply period" }));
  expect(amount("Ravi (2)")).toHaveValue("400");
  await pick("to month", "March");
  expect(amount("Asha (1)")).toHaveValue("300");
  expect(amount("Ravi (2)")).toHaveValue("400");
  changeRavi();
  fireEvent.click(screen.getByRole("button", { name: "Use shared period" }));
  expect(amount("Ravi (2)")).toHaveValue("600");
  changeRavi();
  await pick("employee from month", "February");
  fireEvent.click(screen.getByRole("button", { name: "Apply period" }));
  fireEvent.change(amount("Ravi (2)"), { target: { value: "375" } });
  fireEvent.click(screen.getByRole("button", { name: /Save receipt/ }));
  expect(await screen.findByText(/Receipt #55 saved/)).toHaveTextContent("₹675.00");
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(await screen.findByRole("checkbox", { name: "Select all listed members" })).not.toBeChecked();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  const [, req] = global.fetch.mock.calls.find(([, options]) => options.method === "POST");
  const year = new Date().getFullYear();
  expect(JSON.parse(req.body)).toMatchObject({
    fromMonth: `${year}-01`, toMonth: `${year}-03`,
    payments: [{ memberId: "1", amount: "300" }, { memberId: "2", amount: "375", fromMonth: `${year}-02`, toMonth: `${year}-03` }],
  });
}, 35000);

test("shows the duplicate-month warning and keeps the payment editable", async () => {
  useAuth.mockReturnValue({ auth: { accessToken: "test-token" } });
  const warning = "सभासद आशा (#1) यांची जानेवारी 2028 महिन्याची वर्गणी आधीच जमा आहे (पावती क्र. 42).";
  global.fetch = jest.fn(async (url, options) => {
    if (options.method === "POST") return { ok: false, status: 409, json: async () => ({ message: warning }) };
    const member = { memberId: "1", memberNameMarathi: "आशा", monthlyFee: 200 };
    return { ok: true, json: async () => url === "/api/apmcs" ? [] : [member] };
  });

  render(<Payment committee={{ apmcId: "101", name: "Pune" }} />);
  const member = await screen.findByRole("checkbox", { name: "Select आशा (1)" });
  fireEvent.click(member);
  for (const field of ["from", "to"]) {
    fireEvent.click(screen.getByRole("button", { name: `Choose ${field} month` }));
    fireEvent.click(await screen.findByRole("radio", { name: "January" }));
    await waitFor(() => expect(screen.queryByRole("radio", { name: "January" })).not.toBeInTheDocument());
  }
  fireEvent.click(screen.getByRole("button", { name: /Save receipt/ }));
  expect(await screen.findByRole("alert")).toHaveTextContent(warning);
  expect(member).toBeChecked();
  expect(screen.getByRole("textbox", { name: "Amount for आशा (1)" })).toHaveValue("200");
  expect(screen.queryByRole("link", { name: /Print receipt/ })).not.toBeInTheDocument();
  fireEvent.click(member);
  expect(screen.queryByText(warning)).not.toBeInTheDocument();
}, 20000);

test("filters members and saves one receipt for a range of months across years", async () => {
  useAuth.mockReturnValue({ auth: { accessToken: "test-token" } });
  const respond = (data) => Promise.resolve({ ok: true, json: async () => data });
  const members = [
    { memberId: "1", memberNameEnglish: "Asha", apmcId: "101" },
    { memberId: "2", memberNameEnglish: "Ravi", apmcId: "101", monthlyFee: 200, postName: "लिपिक" },
    { memberId: "3", memberNameEnglish: "Ajay", apmcId: "202" },
  ];
  global.fetch = jest.fn((url, options) => {
    if (url === "/api/apmcs") return respond([{ apmcId: 101, apmcName: "Pune", distNameMr: "पुणे" }]);
    if (options.method === "POST") return respond({ receiptId: "42", totalAmount: "750.50", memberCount: 2 });
    if (url.endsWith("/receipts?receiptId=42")) return respond(members.slice(0, 2).map((member, i) => ({
      ...member, receiptId: "42", paymentId: String(i), amount: i ? "600.00" : "150.50",
    })));
    return respond(url.includes("apmcId=101") ? members.slice(0, 2) : members);
  });

  render(<Payment />);
  const memberRequests = () => global.fetch.mock.calls.map(([url]) => url).filter(url => url.includes("/members?"));
  expect(memberRequests()).toEqual([]);
  const filter = screen.getByRole("combobox", { name: /APMC/ });
  await waitFor(() => expect(filter).toBeEnabled());
  fireEvent.keyDown(filter, { key: "ArrowDown" });
  fireEvent.click(await screen.findByRole("option", { name: /Pune/ }));

  await screen.findByText("Asha");
  const scopedUrl = "/api/v1/payment-collections/members?apmcId=101&eligibleOnly=true";
  expect(memberRequests()).toEqual([scopedUrl]);
  fireEvent.change(filter, { target: { value: "" } });
  expect(screen.queryByText("Asha")).not.toBeInTheDocument();
  expect(memberRequests()).toEqual([scopedUrl]);
  fireEvent.keyDown(filter, { key: "ArrowDown" });
  fireEvent.click(await screen.findByRole("option", { name: /Pune/ }));
  const asha = await screen.findByRole("checkbox", { name: "Select Asha (1)" });
  expect(screen.getByRole("columnheader", { name: "पद / Post" })).toBeInTheDocument();
  expect(screen.queryByRole("columnheader", { name: "APMC ID" })).not.toBeInTheDocument();
  expect(screen.getByRole("row", { name: /Ravi/ })).toHaveTextContent("लिपिक");
  expect(asha.closest("tr")).toHaveTextContent("पद नोंदलेले नाही");
  expect(screen.queryByText("Ajay")).not.toBeInTheDocument();
  expect(asha).not.toBeChecked();
  fireEvent.click(screen.getByRole("checkbox", { name: "Select all listed members" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Amount for Asha (1)" }), { target: { value: "150.50" } });
  fireEvent.click(screen.getByRole("button", { name: /Save receipt/ }));
  expect(screen.getByText("Choose both From month and To month.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Choose from month" }));
  fireEvent.click(await screen.findByRole("radio", { name: "December" }));
  await waitFor(() => expect(screen.queryByRole("radio", { name: "December" })).not.toBeInTheDocument());
  const year = new Date().getFullYear();
  const endYear = year + 1;
  expect(screen.getByText(`Available from Dec ${year}. Earlier months are disabled.`)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Choose to month" }));
  const january = await screen.findByRole("radio", { name: "January" });
  expect(january).toBeDisabled();
  expect(january).toHaveStyle({ textDecoration: "line-through" });
  expect(screen.getByRole("radio", { name: "November" })).toBeDisabled();
  expect(screen.getByRole("radio", { name: "December" })).toBeEnabled();
  fireEvent.click(screen.getByRole("radio", { name: "December" }));
  await waitFor(() => expect(screen.getByRole("textbox", { name: "Amount for Ravi (2)" })).toHaveValue("200"));
  fireEvent.click(screen.getByRole("button", { name: "Choose to month" }));
  fireEvent.click(await screen.findByRole("button", { name: /switch to year view/i }));
  expect(screen.queryByRole("radio", { name: String(year - 1) })).not.toBeInTheDocument();
  fireEvent.click(await screen.findByRole("radio", { name: String(endYear) }));
  fireEvent.click(await screen.findByRole("radio", { name: "February" }));
  expect(screen.getByRole("textbox", { name: "Amount for Ravi (2)" })).toHaveValue("600");

  expect(screen.queryByLabelText(/From date/)).not.toBeInTheDocument();
  expect(screen.queryByLabelText(/To date/)).not.toBeInTheDocument();
  expect(screen.getByRole("heading", { name: /Receipt details/ })).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: /Payment period/ })).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText(/Receipt date/), { target: { value: `${year}-12-03` } });
  fireEvent.click(screen.getByRole("button", { name: /Save receipt/ }));

  expect(await screen.findByText(/Receipt #42 saved/)).toHaveTextContent("₹750.50");
  const print = jest.spyOn(window, "print").mockImplementation(() => {});
  const button = await screen.findByRole("button", { name: /Print receipt/ });
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
  expect(print).toHaveBeenCalledTimes(1);
  fireEvent(window, new Event("afterprint"));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByText(/Select an APMC to view members/)).toBeInTheDocument();
  expect(memberRequests()).toEqual([scopedUrl, scopedUrl]);
  expect(screen.getByRole("button", { name: /Save receipt/ })).toBeDisabled();
  const [url, options] = global.fetch.mock.calls.find(([, request]) => request.method === "POST");
  expect(url).toBe("/api/v1/payment-collections");
  expect(options.headers.Authorization).toBe("Bearer test-token");
  expect(JSON.parse(options.body)).toMatchObject({
    apmcId: "101", fromMonth: `${year}-12`, toMonth: `${endYear}-02`, receiptDate: `${year}-12-03`,
    payments: [{ memberId: "1", amount: "150.50" }, { memberId: "2", amount: "600" }],
  });
  expect(screen.queryByText("Asha")).not.toBeInTheDocument();
}, 30000);
