import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useAuth } from "../../auth/AuthContext";
import OperatorRegistrationPage from "./OperatorRegistrationPage";

jest.mock("../../auth/AuthContext", () => ({ useAuth: jest.fn() }));

test("submits the four operator fields and displays the issued login", async () => {
  useAuth.mockReturnValue({ auth: { accessToken: "admin-token" } });
  const previousFetch = global.fetch;
  global.fetch = jest.fn(async (url) => ({
    ok: true, json: async () => url.startsWith("/api/transliterate")
      ? { transliteration: "आशा पाटील" } : { username: "9876501234", password: "9876501234" },
  }));
  try {
    render(<OperatorRegistrationPage />);
    const fields = [
      [/Name in English/, "Asha Patil"],
      [/Mobile number/, "9876501234"],
      [/Email address/, "asha@example.test"],
    ];
    fields.forEach(([label, value]) => fireEvent.change(screen.getByLabelText(label), { target: { value } }));
    await waitFor(() => expect(screen.getByLabelText(/Name in Marathi/)).toHaveValue("आशा पाटील"));
    expect(global.fetch).toHaveBeenCalledWith("/api/transliterate?text=Asha%20Patil", expect.anything());
    fireEvent.click(screen.getByRole("button", { name: /Register operator/ }));
    expect(await screen.findByText("Operator registered")).toBeInTheDocument();
    expect(screen.getByText("9876501234", { selector: "code" })).toBeInTheDocument();
    const [url, request] = global.fetch.mock.calls[1];
    expect(url).toBe("/api/admin/operators/register");
    expect(request.headers.Authorization).toBe("Bearer admin-token");
    expect(JSON.parse(request.body)).toEqual({
      englishName: "Asha Patil", marathiName: "आशा पाटील", mobileNumber: "9876501234", email: "asha@example.test",
    });
  } finally {
    global.fetch = previousFetch;
  }
});
