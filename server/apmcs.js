const express = require('express');

module.exports = function apmcs({ http, baseUrl = 'http://localhost:8081' }) {
  const router = express.Router();
  router.get('/', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const authorization = req.headers.authorization;
    if (!authorization?.match(/^Bearer\s+\S+$/i)) return res.status(401).json({ message: 'Please sign in again.' });
    try {
      // Match registration: the business API verifies the logged-in user's
      // token. A service-account token is not an Operator's session.
      const response = await http.get(`${baseUrl}/api/v1/apmcs`, {
        headers: { Authorization: authorization }, timeout: 10000,
      });
      res.json(response.data);
    } catch (error) {
      const status = error.response?.status;
      if (status === 401 || status === 403) return res.status(status).json({ message: 'Your session does not have access to the APMC list. Please sign in again.' });
      res.status(502).json({ message: 'The APMC list is unavailable. Please try again.' });
    }
  });
  return router;
};
