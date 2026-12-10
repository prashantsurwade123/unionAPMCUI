import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ApmcSelect, { normalizeApmcs } from "./ApmcSelect";
import { useAuth } from "../auth/AuthContext";
jest.mock("../auth/AuthContext", () => ({ useAuth: jest.fn() }));
const originalFetch = global.fetch;
afterAll(() => { global.fetch = originalFetch; });
beforeEach(() => {
  useAuth.mockReturnValue({ auth: { accessToken: "operator-token" }, refreshAccessToken: jest.fn().mockResolvedValue({ accessToken: "renewed-token" }) });
  global.fetch = jest.fn();
});
const rows = [{ apmc_id: 42, apmc_name: "Pune Market Committee", dist_name_mr: "District Marathi" }];
test("normalizes IDs and district labels from supported API wrappers", () => {
  expect(normalizeApmcs(rows)).toEqual([{
    id: 42,
    label: "Pune Market Committee (District Marathi) - 42",
    name: "Pune Market Committee",
    districtName: "District Marathi",
  }]);
  expect(normalizeApmcs({ content: rows })).toEqual(normalizeApmcs(rows));
  expect(() => normalizeApmcs([{ apmc_id: 42 }])).toThrow();
});
test("uses district name when English APMC name is unavailable", () => {
  expect(normalizeApmcs([{ apmc_id: 43, dist_name_mr: "District Marathi" }])).toEqual([
    { id: 43, label: "District Marathi - 43", name: "", districtName: "District Marathi" },
  ]);
});
test("loads authenticated options and selects the real APMC ID", async () => {
  const committees = [
    ...rows,
    { apmc_id: 2, apmc_name: "satara", dist_name_mr: "सातारा" },
    { apmc_id: 8, apmc_name: "akola", dist_name_mr: "अकोला" },
  ];
  global.fetch.mockResolvedValue({ ok: true, status: 200, json: async () => committees });
  const onChange = jest.fn(); render(<ApmcSelect value="" onChange={onChange} />);
  await waitFor(() => expect(screen.getByRole("combobox")).not.toBeDisabled());
  fireEvent.mouseDown(screen.getByRole("combobox"));
  expect((await screen.findAllByRole("option")).map(option => option.textContent)).toEqual([
    "akola (अकोला) - 8", "Pune Market Committee (District Marathi) - 42", "satara (सातारा) - 2",
  ]);
  fireEvent.click(await screen.findByRole("option", { name: "Pune Market Committee (District Marathi) - 42" }));
  expect(onChange.mock.calls[0][0].target).toEqual(expect.objectContaining({ name: "apmc_id", value: 42 }));
  expect(global.fetch.mock.calls[0][1].headers.Authorization).toBe("Bearer operator-token");
});
test("sorts Marathi names and district-only labels, using the ID to break ties", () => {
  const committees = [
    { apmcId: "10", apmcName: "पुणे", distNameMr: "पुणे" },
    { apmcId: "3", apmcName: "सातारा", distNameMr: "सातारा" },
    { apmcId: "20", distNameMr: "अकोला" },
    { apmcId: "2", apmcName: "पुणे", distNameMr: "पुणे" },
  ];
  expect(normalizeApmcs(committees).map(option => option.id)).toEqual(["20", "2", "10", "3"]);
});
test("lists Marathi committee labels in English A–Z order using their English identifiers", async () => {
  const committees = [
    { apmcId: "chandrapur", apmcName: "चंद्रपूर", distNameMr: "चंद्रपूर" },
    { apmcId: "Baramati", apmcName: "बारामती", distNameMr: "पुणे" },
    { apmcId: "aamgaon", apmcName: "आमगांव", distNameMr: "गोंदिया" },
    { apmcId: "achalpur", apmcName: "अचलपुर", distNameMr: "अमरावती" },
  ];
  global.fetch.mockResolvedValue({ ok: true, json: async () => committees });
  render(<ApmcSelect value="" onChange={jest.fn()} />);
  const dropdown = screen.getByRole("combobox");
  await waitFor(() => expect(dropdown).toBeEnabled());
  fireEvent.mouseDown(dropdown);
  expect((await screen.findAllByRole("option")).map(option => option.textContent)).toEqual([
    "आमगांव (गोंदिया) - aamgaon", "अचलपुर (अमरावती) - achalpur",
    "बारामती (पुणे) - Baramati", "चंद्रपूर (चंद्रपूर) - chandrapur",
  ]);
});
test("refreshes expired user tokens and retries the lookup once", async () => {
  global.fetch.mockResolvedValueOnce({ ok: false, status: 401 }).mockResolvedValueOnce({ ok: true, status: 200, json: async () => rows });
  render(<ApmcSelect value="" onChange={jest.fn()} />);
  await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));
  expect(global.fetch.mock.calls[1][1].headers.Authorization).toBe("Bearer renewed-token");
});
test("failed load disables selection and retry recovers", async () => {
  global.fetch.mockResolvedValueOnce({ ok: false, status: 500 }).mockResolvedValueOnce({ ok: true, status: 200, json: async () => rows });
  render(<ApmcSelect value="" onChange={jest.fn()} />);
  await waitFor(() => expect(screen.getAllByRole("button").some(button => !button.disabled)).toBe(true));
  expect(screen.getByRole("combobox")).toBeDisabled();
  fireEvent.click(screen.getAllByRole("button").find(button => !button.disabled));
  await waitFor(() => expect(screen.getByRole("combobox")).not.toBeDisabled());
});


test("search narrows a long list by English APMC name or ID", async () => {
  global.fetch.mockResolvedValue({ ok: true, status: 200, json: async () => [...rows, { apmc_id: 99, apmc_name: "Nashik Market Committee", dist_name_mr: "Another District" }] });
  render(<ApmcSelect value="" onChange={jest.fn()} />);
  await waitFor(() => expect(screen.getByRole("combobox")).not.toBeDisabled());
  fireEvent.focus(screen.getByRole("combobox"));
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "Nashik" } });
  expect(await screen.findByRole("option", { name: "Nashik Market Committee (Another District) - 99" })).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole("option", { name: "Pune Market Committee (District Marathi) - 42" })).not.toBeInTheDocument());
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "42" } });
  expect(await screen.findByRole("option", { name: "Pune Market Committee (District Marathi) - 42" })).toBeInTheDocument();
});
