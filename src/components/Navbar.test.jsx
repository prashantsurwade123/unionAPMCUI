import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "@mui/material/styles";
import Navbar from "./Navbar";
import theme from "../theme";

// CRA's Jest resolver predates React Router's subpath exports.
jest.mock("react-router-dom", () => {
  global.TextEncoder = require("util").TextEncoder;
  global.TextDecoder = require("util").TextDecoder;
  return jest.requireActual("react-router");
});

jest.mock("../auth/AuthContext", () => ({
  useAuth: () => ({
    auth: { username: "admin", roles: ["APMC_Admin"] },
    isOperator: false,
    isAdmin: true,
    logout: jest.fn(),
  }),
}));

beforeEach(() => {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches: false, media: query, onchange: null,
    addListener: jest.fn(), removeListener: jest.fn(),
    addEventListener: jest.fn(), removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
  Element.prototype.scrollIntoView = jest.fn();
});



test.each(["news", "circulars"])("Admin can navigate from login to the home %s section with the full header retained", async (section) => {
  const { container, unmount } = render(
    <ThemeProvider theme={theme}>
      <MemoryRouter initialEntries={["/login"]}>
        <Navbar />
        <Routes>
          <Route path="/login" element={<div>Login page</div>} />
          <Route path="/" element={<div id={section}>Target section</div>} />
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  );
  expect(container.querySelector('a[href="/admin/dashboard"]')).toBeInTheDocument();
  const header = screen.getByRole("banner");
  expect(header).toHaveStyle({ position: "sticky", top: "0px" });
  expect(header).toContainElement(screen.getByText("Admin"));
  expect(header.querySelector("img")).toBeInTheDocument();
  fireEvent.click(container.querySelector(`a[href="/#${section}"]`));
  await waitFor(() => expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ block: "start" }));
  expect(screen.getByText("Target section")).toBeInTheDocument();
  expect(header).toBeInTheDocument();
  unmount();
  expect(document.documentElement.style.getPropertyValue("--site-header-height")).toBe("");
});
