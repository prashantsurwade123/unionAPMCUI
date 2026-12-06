import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Payment from "./Payment";
import { useAuth } from "../auth/AuthContext";

jest.mock("../auth/AuthContext", () => ({ useAuth: jest.fn() }));

const originalFetch = global.fetch;
afterEach(() => {
  global.fetch = originalFetch;
});

test("filters members and saves one receipt for a range of months across years", async () => {
  useAuth.mockReturnValue({ auth: { accessToken: "test-token" } });
  const respond = (data) => Promise.resolve({ ok: true, json: async () => data });
  const members = [
    { memberId: "1", memberNameEnglish: "Asha", apmcId: "101" },
    { memberId: "2", memberNameEnglish: "Ravi", apmcId: "101", monthlyFee: 200 },
    { memberId: "3", memberNameEnglish: "Ajay", apmcId: "202" },
  ];
  global.fetch = jest.fn((url, options) => {
    if (url === "/api/apmcs") return respond([{ apmcId: 101, apmcName: "Pune", distNameMr: "पुणे" }]);
    if (options.method === "POST") return respond({ receiptId: "42", totalAmount: "750.50", memberCount: 2 });
    return respond(url.includes("apmcId=101") ? members.slice(0, 2) : members);
  });

  render(<Payment />);
  expect(await screen.findByText("Ajay")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: "Select Ajay (3)" }));
  const filter = screen.getByRole("combobox", { name: /APMC/ });
  await waitFor(() => expect(filter).toBeEnabled());
  fireEvent.keyDown(filter, { key: "ArrowDown" });
  fireEvent.click(await screen.findByRole("option", { name: /Pune/ }));

  const asha = await screen.findByRole("checkbox", { name: "Select Asha (1)" });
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
  expect(screen.getByRole("link", { name: /Print receipt/ }))
    .toHaveAttribute("href", "/payment/receipts?receiptId=42");
  const [url, options] = global.fetch.mock.calls.find(([, request]) => request.method === "POST");
  expect(url).toBe("/api/v1/payment-collections");
  expect(options.headers.Authorization).toBe("Bearer test-token");
  expect(JSON.parse(options.body)).toMatchObject({
    apmcId: "101", fromMonth: `${year}-12`, toMonth: `${endYear}-02`, receiptDate: `${year}-12-03`,
    payments: [{ memberId: "1", amount: "150.50" }, { memberId: "2", amount: "600" }],
  });
  expect(asha).not.toBeChecked();
}, 30000);
