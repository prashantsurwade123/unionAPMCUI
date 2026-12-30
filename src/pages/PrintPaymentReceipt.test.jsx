import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import PrintPaymentReceipt from "./PrintPaymentReceipt";
import { useAuth } from "../auth/AuthContext";

jest.mock("react-router-dom", () => {
  global.TextEncoder = require("util").TextEncoder;
  global.TextDecoder = require("util").TextDecoder;
  return jest.requireActual("react-router");
});
jest.mock("../auth/AuthContext", () => ({ useAuth: jest.fn() }));

test("prints one mixed-period receipt with each employee's name and dates above the table", async () => {
  useAuth.mockReturnValue({ auth: { accessToken: "test-token" } });
  const originalFetch = global.fetch;
  const receipt = { receiptId: "23", receiptDate: "2028-03-10", modeName: "Cash" };
  const rows = [
    { ...receipt, memberId: "1", paymentId: "31", memberNameEnglish: "Asha", amount: "100.00", fromDate: "2028-01-01", toDate: "2028-01-31" },
    { ...receipt, memberId: "2", paymentId: "32", memberNameEnglish: "Ravi", amount: "400.00", fromDate: "2028-02-01", toDate: "2028-03-31" },
  ];
  global.fetch = jest.fn(async (path) => ({ ok: true, json: async () => path.endsWith("/receipts?receiptId=23") ? rows : { rows, hasNext: false } }));
  try {
    render(<MemoryRouter><PrintPaymentReceipt /></MemoryRouter>);
    fireEvent.click(await screen.findByRole("button", { name: "Preview receipt 23" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(await dialog.findByText("Asha (#1) · 01 Jan 2028 – 31 Jan 2028")).toBeInTheDocument();
    expect(dialog.getByText("Ravi (#2) · 01 Feb 2028 – 31 Mar 2028")).toBeInTheDocument();
    for (const copy of screen.getAllByLabelText("Member payment receipt")) {
      expect(within(copy).getByRole("heading", { name: "वर्गणी पावती" })).toBeInTheDocument();
      expect(within(copy).getByText("Membership Payment Receipt")).toBeInTheDocument();
      expect(within(copy).getByRole("cell", { name: "Asha" })).toHaveTextContent(/^Asha$/);
      expect(within(copy).getByRole("cell", { name: "Ravi" })).toHaveTextContent(/^Ravi$/);
    }
    expect(document.querySelector(".receipt-print-sheet")).toHaveTextContent("₹500.00");
  } finally { global.fetch = originalFetch; }
});

test("finds receipts for a member selected by name within an APMC", async () => {
  useAuth.mockReturnValue({ auth: { accessToken: "test-token" } });
  const originalFetch = global.fetch;
  global.fetch = jest.fn(async (path) => ({
    ok: true,
    json: async () => {
      if (path === "/api/apmcs") return [{ apmcId: 101, apmcName: "Pune", distNameMr: "पुणे" }];
      if (path.endsWith("/members?apmcId=101")) return [
        { memberId: "55", memberNameEnglish: "Asha Patil", memberNameMarathi: "आशा पाटील" },
      ];
      return { rows: [], hasNext: false };
    },
  }));
  try {
    render(<MemoryRouter><PrintPaymentReceipt /></MemoryRouter>);
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Search by" }));
    fireEvent.click(await screen.findByRole("option", { name: "Member name" }));
    const member = screen.getByRole("combobox", { name: /Member name/ });
    expect(member).toBeDisabled();
    const apmc = await screen.findByRole("combobox", { name: /APMC/ });
    await waitFor(() => expect(apmc).toBeEnabled());
    fireEvent.keyDown(apmc, { key: "ArrowDown" });
    fireEvent.click(await screen.findByRole("option", { name: /Pune/ }));
    await waitFor(() => expect(global.fetch).toHaveBeenCalledWith(
      "/api/v1/payment-collections/members?apmcId=101", expect.anything(),
    ));
    fireEvent.change(member, { target: { value: "Asha" } });
    fireEvent.click(await screen.findByRole("option", { name: /Asha Patil/ }));
    fireEvent.click(screen.getByRole("button", { name: /Search/i }));
    expect(await screen.findByRole("button", { name: "Show all receipts" })).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith("/api/v1/payment-collections/members?apmcId=101", expect.anything());
    expect(global.fetch).toHaveBeenCalledWith("/api/v1/payment-collections/receipts/list?page=0&grouped=true&memberId=55", expect.anything());
  } finally {
    global.fetch = originalFetch;
  }
}, 20000);

test("lists saved receipts immediately and loads the next page", async () => {
  useAuth.mockReturnValue({ auth: { accessToken: "test-token" } });
  const originalFetch = global.fetch;
  global.fetch = jest.fn(async (path) => {
    const secondPage = path.includes("page=1&grouped=true");
    return {
      ok: true,
      json: async () => ({
        rows: [{ receiptId: secondPage ? "41" : "42", receiptDate: "2026-12-03",
          paymentId: secondPage ? "24" : "25", memberId: "1", amount: "150.50",
          memberNameMarathi: "आशा पाटील", apmcName: "Pune" }],
        hasNext: !secondPage,
      }),
    };
  });
  try {
    render(<MemoryRouter><PrintPaymentReceipt /></MemoryRouter>);
    const grid = within(await screen.findByRole("table", { name: "Saved member receipts" }));
    expect(grid.getByRole("columnheader", { name: "APMC Name" })).toBeInTheDocument();
    expect(grid.getByRole("columnheader", { name: "कालावधी / Duration" })).toBeInTheDocument();
    expect(grid.getByRole("cell", { name: "—" })).toBeInTheDocument();
    expect(grid.queryByRole("columnheader", { name: "Member" })).not.toBeInTheDocument();
    expect(grid.getByRole("cell", { name: "Pune" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Preview receipt 42" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("From month"), { target: { value: "2026-11" } });
    fireEvent.change(screen.getByLabelText("To month"), { target: { value: "2026-12" } });
    fireEvent.click(screen.getByRole("button", { name: /Search/i }));
    await screen.findByRole("button", { name: "Preview receipt 42" });
    expect(global.fetch).toHaveBeenCalledWith(
      "/api/v1/payment-collections/receipts/list?page=0&grouped=true&fromMonth=2026-11&toMonth=2026-12", expect.anything(),
    );
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByRole("button", { name: "Preview receipt 41" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    expect(global.fetch).toHaveBeenCalledWith(
      "/api/v1/payment-collections/receipts/list?page=1&grouped=true&fromMonth=2026-11&toMonth=2026-12", expect.anything(),
    );
  } finally {
    global.fetch = originalFetch;
  }
}, 15000);

test("lists and prints one shared receipt containing every member and the total", async () => {
  useAuth.mockReturnValue({ auth: { accessToken: "test-token" } });
  const originalFetch = global.fetch;
  const print = jest.spyOn(window, "print").mockImplementation(() => {});
  const receipt = {
    receiptId: "42", receiptDate: "2026-12-03", fromDate: "2026-12-01", toDate: "2027-02-28",
    modeName: "Online", modeNo: "TXN-001", apmcId: "101",
  };
  const rows = [
    { ...receipt, paymentId: "25", memberId: "1", memberNameMarathi: "आशा पाटील", amount: "150.50" },
    { ...receipt, paymentId: "26", memberId: "2", memberNameMarathi: "रवी शिंदे", amount: "200.00" },
  ];
  global.fetch = jest.fn(async (path) => ({
    ok: true, json: async () => path.endsWith("/receipts?receiptId=42")
      ? [{ ...rows[0], postName: "सचिव" }, { ...rows[1], postName: "लेखापाल" }]
      : { rows, hasNext: false },
  }));
  try {
    render(
      <MemoryRouter initialEntries={["/admin/print-payment-receipt?receiptId=42"]}><PrintPaymentReceipt /></MemoryRouter>,
    );
    const grid = within(await screen.findByRole("table", { name: "Matching member payments" }));
    expect(grid.getAllByRole("row")).toHaveLength(2);
    expect(grid.getByRole("cell", { name: "Dec 2026 – Feb 2027 (3 महिने)" })).toBeInTheDocument();
    expect(grid.queryByRole("cell", { name: /आशा पाटील|रवी शिंदे/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(grid.getByRole("button", { name: "Preview receipt 42" }));
    const dialog = within(await screen.findByRole("dialog", { name: /Receipt preview/ }));
    const preview = within(await dialog.findByRole("article", { name: "Member payment receipt" }));
    expect(preview.getByText("आशा पाटील")).toBeInTheDocument();
    expect(preview.getByText("₹150.50")).toBeInTheDocument();
    expect(preview.getByText("पासून / From").nextElementSibling).toHaveTextContent("01 Dec 2026");
    expect(preview.getByText("पर्यंत / To").nextElementSibling).toHaveTextContent("28 Feb 2027");
    const memberTable = within(preview.getByRole("table"));
    expect(memberTable.queryByRole("columnheader", { name: /From|To$/ })).not.toBeInTheDocument();
    expect(memberTable.getByRole("columnheader", { name: "पद / Post" })).toBeInTheDocument();
    expect(within(memberTable.getByRole("row", { name: /आशा पाटील/ })).getByRole("cell", { name: "सचिव" })).toBeInTheDocument();
    expect(within(memberTable.getByRole("row", { name: /रवी शिंदे/ })).getByRole("cell", { name: "लेखापाल" })).toBeInTheDocument();
    const sheet = document.querySelector(".receipt-print-sheet");
    expect(sheet).toHaveTextContent("आशा पाटील");
    expect(sheet).toHaveTextContent("रवी शिंदे");
    expect(sheet).toHaveTextContent("₹200.00");
    expect(sheet).toHaveTextContent("₹350.50");
    expect(sheet).toHaveTextContent("सचिव");
    expect(sheet).toHaveTextContent("लेखापाल");
    expect(sheet).toHaveTextContent("28 Feb 2027");
    fireEvent.click(dialog.getByRole("button", { name: /Print receipt/ }));
    expect(print).toHaveBeenCalledTimes(1);
    fireEvent.click(dialog.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(global.fetch).toHaveBeenCalledWith("/api/v1/payment-collections/receipts/list?page=0&grouped=true&receiptId=42",
      expect.objectContaining({ headers: { Authorization: "Bearer test-token" } }));
  } finally {
    global.fetch = originalFetch;
    print.mockRestore();
  }
}, 15000);
