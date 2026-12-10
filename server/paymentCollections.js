const express = require("express");

module.exports = function paymentCollections({ http, baseUrl = "http://localhost:8081" }) {
  const router = express.Router();
  const backendUrl = `${baseUrl}/api/v1/payment-collections`;

  const forward = (path, queryKeys = []) => async (req, res) => {
    res.set("Cache-Control", "no-store");
    const authorization = req.headers.authorization;
    if (!authorization?.match(/^Bearer\s+\S+$/i)) {
      return res.status(401).json({ message: "Please sign in again." });
    }

    try {
      const response = await http.request({
        method: req.method,
        url: backendUrl + path,
        headers: { Authorization: authorization },
        params: Object.fromEntries(queryKeys.filter((key) => typeof req.query[key] === "string")
          .map((key) => [key, req.query[key]])),
        data: ["POST", "PUT"].includes(req.method) ? req.body : undefined,
        timeout: 15000,
        validateStatus: () => true,
      });
      if (response.status < 500) return res.status(response.status).send(response.data);
    } catch (error) {
      console.error("Payment collection API connection failed:", error.code || error.name);
    }

    if (path === "/post-fees") return res.status(502).json({ message: "Could not confirm the current fees. Reload and try again." });
    const message = req.method === "POST"
      ? "The receipt status could not be confirmed. Check whether it was recorded before submitting again."
      : path.startsWith("/receipts") ? "Receipts are unavailable. Please try again." : "The member list is unavailable. Please try again.";
    return res.status(502).json({ message });
  };

  router.get("/members", forward("/members", ["apmcId", "orderByPost", "eligibleOnly"]));
  router.get("/post-fees", forward("/post-fees"));
  router.put("/post-fees", forward("/post-fees"));
  router.get("/receipts", forward("/receipts", ["receiptId", "memberId", "grouped"]));
  router.get("/receipts/list", forward("/receipts/list", ["page", "grouped", "receiptId", "memberId", "fromMonth", "toMonth"]));
  router.post("/", forward(""));
  return router;
};
