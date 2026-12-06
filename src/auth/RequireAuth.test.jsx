import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import RequireAuth from "./RequireAuth";
import { useAuth } from "./AuthContext";

jest.mock("react-router-dom", () => {
  global.TextEncoder = require("util").TextEncoder;
  global.TextDecoder = require("util").TextDecoder;
  return jest.requireActual("react-router");
});
jest.mock("./AuthContext", () => ({ useAuth: jest.fn() }));

test.each([
  ["Admin", { auth: {}, isAdmin: true, isOperator: false }, "APMC_Admin", true],
  ["Operator", { auth: {}, isAdmin: false, isOperator: true }, "APMC_Admin", false],
  ["Other role", { auth: {}, isAdmin: false, isOperator: false }, "APMC_Admin", false],
  ["Admin without Operator permission", { auth: {}, isAdmin: true, isOperator: false }, "APMC_Operator", false],
  ["Operator on existing routes", { auth: {}, isAdmin: false, isOperator: true }, "APMC_Operator", true],
])("%s access is checked against %s", (_, auth, allowedRole, permitted) => {
  useAuth.mockReturnValue(auth);
  render(<MemoryRouter><RequireAuth allowedRole={allowedRole}><div>Dashboard stats</div></RequireAuth></MemoryRouter>);
  expect(Boolean(screen.queryByText("Dashboard stats"))).toBe(permitted);
});

test("signed-out visitors are redirected to login", () => {
  useAuth.mockReturnValue({ auth: null });
  render(<MemoryRouter initialEntries={["/admin/dashboard"]}><Routes>
    <Route path="/admin/dashboard" element={<RequireAuth allowedRole="APMC_Admin"><div>Dashboard stats</div></RequireAuth>} />
    <Route path="/login" element={<div>Login required</div>} />
  </Routes></MemoryRouter>);
  expect(screen.getByText("Login required")).toBeInTheDocument();
});
