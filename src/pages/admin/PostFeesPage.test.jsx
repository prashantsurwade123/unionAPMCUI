import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import PostFeesPage from "./PostFeesPage";
import { collectionRequest } from "../paymentCollectionsApi";

jest.mock("../../auth/AuthContext", () => ({ useAuth: () => ({ auth: { accessToken: "admin" } }) }));
jest.mock("../paymentCollectionsApi", () => ({ collectionRequest: jest.fn() }));

test("keeps edits across searches and saves only changed whole-rupee fees", async () => {
  const posts = [
    { postId: 1, marathiName: "सचिव", englishName: "Secretary", monthlyFee: 500 },
    { postId: 2, marathiName: "लेखापाल", englishName: "Accountant", monthlyFee: null },
  ];
  collectionRequest.mockResolvedValueOnce(posts)
    .mockResolvedValueOnce([posts[0], { ...posts[1], monthlyFee: 0 }]);
  render(<PostFeesPage />);
  const fee = await screen.findByRole("textbox", { name: "Monthly fee for लेखापाल" });
  const save = screen.getByRole("button", { name: "Save changes" });
  expect(save).toBeDisabled();
  fireEvent.change(fee, { target: { value: "1.5" } });
  expect(save).toBeDisabled();
  fireEvent.change(fee, { target: { value: "0" } });
  fireEvent.change(screen.getByLabelText(/Search posts/), { target: { value: "secretary" } });
  expect(screen.queryByText("लेखापाल")).not.toBeInTheDocument();
  fireEvent.click(save);
  expect(await screen.findByText("Saved monthly fees for 1 post.")).toBeInTheDocument();
  expect(collectionRequest).toHaveBeenLastCalledWith("/post-fees", {
    method: "PUT", body: JSON.stringify([{ postId: 2, previousFee: null, monthlyFee: 0 }]),
  }, expect.anything());
  expect(save).toBeDisabled();
});
