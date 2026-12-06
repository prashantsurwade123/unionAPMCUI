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
  global.fetch.mockResolvedValue({ ok: true, status: 200, json: async () => rows });
  const onChange = jest.fn(); render(<ApmcSelect value="" onChange={onChange} />);
  await waitFor(() => expect(screen.getByRole("combobox")).not.toBeDisabled());
  fireEvent.mouseDown(screen.getByRole("combobox"));
  fireEvent.click(await screen.findByRole("option", { name: "Pune Market Committee (District Marathi) - 42" }));
  expect(onChange.mock.calls[0][0].target).toEqual(expect.objectContaining({ name: "apmc_id", value: 42 }));
  expect(global.fetch.mock.calls[0][1].headers.Authorization).toBe("Bearer operator-token");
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
