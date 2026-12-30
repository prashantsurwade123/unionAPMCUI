import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import RegistrationForm, { credentialsForMember } from "./Registrationform";
import { useAuth } from "../auth/AuthContext";

jest.mock("../auth/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("../components/ApmcSelect", () => () => <div />);

beforeEach(() => {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
  useAuth.mockReturnValue({
    auth: null,
    refreshAccessToken: jest.fn(),
  });
});

test("does not ask for username or password and requires the mobile number", () => {
  render(<RegistrationForm />);

  expect(screen.getByText(
    "पूर्ण नाव स्पष्टपणे भरा: पहिले नाव, मधले नाव आणि आडनाव. उदाहरण: आदित्य राजेश पाटील.",
  )).toBeInTheDocument();
  expect(screen.queryByLabelText("युजरनेम")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("पासवर्ड")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "नोंदणी सबमिट करा" }));

  const dialog = screen.getByRole("dialog");
  const alert = within(dialog).getByRole("alert");
  expect(alert).toHaveTextContent("बाजार समिती निवडा.");
  expect(alert).toHaveTextContent("कृपया खालील माहिती दुरुस्त करा:");
  expect(alert).toHaveTextContent("मोबाईल क्रमांक आवश्यक आहे");
  expect(alert).not.toHaveTextContent("पर्यायी मोबाईल क्रमांक आवश्यक आहे");
  expect(alert).not.toHaveTextContent("ईमेल आवश्यक आहे");
  expect(alert).not.toHaveTextContent("युजरनेम");
  expect(alert).not.toHaveTextContent("पासवर्ड");
  expect(alert).not.toHaveTextContent("कृपया खालील त्रुटी तपासा किंवा पुन्हा प्रयत्न करा.");
});

test("shows the mobile number format error without username or password fields", () => {
  const { container } = render(<RegistrationForm />);
  fireEvent.change(container.querySelector('[name="mobile_no2"]'), { target: { value: "123" } });
  fireEvent.change(container.querySelector('[name="email_id"]'), { target: { value: "bad-email" } });
  fireEvent.change(container.querySelector('[name="alternate_mobile_no"]'), { target: { value: "456" } });

  fireEvent.click(screen.getByRole("button", { name: "नोंदणी सबमिट करा" }));

  const dialog = screen.getByRole("dialog");
  const alert = within(dialog).getByRole("alert");
  expect(alert).toHaveTextContent("योग्य ईमेल टाका");
  expect(alert).toHaveTextContent("10 अंकी मोबाईल क्रमांक टाका");
  expect(alert).toHaveTextContent("10 अंकी पर्यायी मोबाईल क्रमांक टाका");
  expect(container.querySelector('[name="username"]')).not.toBeInTheDocument();
  expect(container.querySelector('[name="password"]')).not.toBeInTheDocument();
});

test.each([[false, false], [true, false], [false, true]])("updates the profile (new photo: %s, clear contacts: %s)", async (uploadPhoto, clearContacts) => {
  const member = {
    member_id: 7,
    username: "member007",
    member_name_english: "Asha Patil",
    member_name_marathi: "आशा पाटील",
    gender: "Female",
    dob: "1990-01-02",
    doj: "2015-03-04",
    email_id: "asha@example.com",
    mobile_no2: "9876543210",
    alternate_mobile_no: "9123456789",
    whatsapp_mobile_preference: "ALTERNATE",
    apmc_id: "Pune",
    address: "Main Road",
    qualification: "Graduate",
    role: "Manager",
    profile_photo: "asha.jpg",
    handicap: false,
  };
  const onUpdateSuccess = jest.fn();
  const originalFetch = global.fetch;
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  try {
    useAuth.mockReturnValue({ auth: { accessToken: "test-token" }, refreshAccessToken: jest.fn() });
    global.fetch = jest.fn().mockImplementation(async (url) => ({
      ok: true, status: 200, json: async () => url === "/api/v1/members/posts"
        ? [{ postId: 4, marathiName: "लेखापाल", englishName: "Accountant" }] : { memberId: 7, retirementStatus: "NOT_RETIRED", dor: "2042-03-31" },
    }));
    URL.createObjectURL = jest.fn(() => "blob:test-photo");
    URL.revokeObjectURL = jest.fn();
    const { container, unmount } = render(<RegistrationForm memberToEdit={member} onUpdateSuccess={onUpdateSuccess} />);
    const role = screen.getByRole("combobox", { name: "पद (Role)" });
    await waitFor(() => expect(role).not.toHaveAttribute("aria-disabled", "true"));
    expect(role).toHaveTextContent("Manager");
    if (uploadPhoto) {
      fireEvent.mouseDown(role);
      fireEvent.click(await screen.findByRole("option", { name: "लेखापाल" }));
    }

    expect(container.querySelector('[name="username"]')).not.toBeInTheDocument();
    expect(container.querySelector('[name="password"]')).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "पर्यायी मोबाईल क्रमांक" })).toBeChecked();
    if (clearContacts) {
      for (const field of ["alternate_mobile_no", "email_id"]) {
        const input = container.querySelector('[name="' + field + '"]');
        expect(input).not.toBeRequired();
        fireEvent.change(input, { target: { value: "" } });
      }
      expect(screen.getByRole("radio", { name: "पर्यायी मोबाईल क्रमांक" })).toBeDisabled();
    }
    if (uploadPhoto) fireEvent.click(screen.getByRole("radio", { name: "मुख्य मोबाईल क्रमांक" }));
    if (uploadPhoto) {
      const file = new File(["photo bytes"], "asha.png", { type: "image/png" });
      fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [file] } });
    }
    fireEvent.click(screen.getByRole("button", { name: "बदल जतन करा" }));

    await waitFor(() => expect(onUpdateSuccess).toHaveBeenCalled());
    const confirmation = await screen.findByRole("dialog");
    expect(confirmation).not.toHaveTextContent(/Not Retired/i);
    expect(confirmation.querySelector("time")).toBeNull();
    expect(global.fetch).toHaveBeenCalledWith("/api/v1/members/7", expect.objectContaining({ method: "PUT" }));
    const payload = JSON.parse(global.fetch.mock.calls.find(([url]) => url === "/api/v1/members/7")[1].body);
    expect(payload).toEqual(expect.objectContaining({
      username: "member007",
      postId: uploadPhoto ? 4 : null,
      role: uploadPhoto ? "लेखापाल" : "Manager",
      memberNameEnglish: "Asha Patil",
      memberNameMarathi: "आशा पाटील",
      address: "Main Road",
      qualification: "Graduate",
      alternateMobileNo: clearContacts ? null : "9123456789",
      emailId: clearContacts ? null : "asha@example.com",
      whatsappMobilePreference: clearContacts ? "NONE" : uploadPhoto ? "PRIMARY" : "ALTERNATE",
    }));
    if (uploadPhoto) expect(payload.profilePhoto).toBe("data:image/png;base64,cGhvdG8gYnl0ZXM=");
    else expect(payload).not.toHaveProperty("profilePhoto");
    expect(payload).not.toHaveProperty("password");
    unmount();
  } finally {
    global.fetch = originalFetch;
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  }
}, 20000);

test("uses the mobile number for new account credentials and keeps edited usernames", () => {
  expect(credentialsForMember({ mobile_no2: " 9890012345 " }, null)).toEqual({
    username: "9890012345",
    password: "9890012345",
  });
  expect(credentialsForMember({ username: "member007", mobile_no2: "9890012345" }, { member_id: 7 })).toEqual({
    username: "member007",
  });
});
