const express = require('express');

module.exports = function members({ http, baseUrl = 'http://localhost:8081' }) {
  const router = express.Router();
  const membersUrl = `${baseUrl}/api/v1/members`;

  async function forward(req, res, method, url) {
    res.set('Cache-Control', 'no-store');
    const authorization = req.headers.authorization;
    if (!authorization?.match(/^Bearer\s+\S+$/i)) {
      return res.status(401).json({ message: 'Please sign in again.' });
    }

    try {
      const response = await http.request({
        method,
        url,
        headers: { Authorization: authorization, ...(method === 'put' ? { 'Content-Type': 'application/json' } : {}) },
        ...(method === 'get' ? { params: req.query } : {}),
        ...(method === 'put' ? { data: req.body } : {}),
        timeout: 10000,
      });
      if (response.status === 204 || response.data === undefined) return res.status(response.status).end();
      return res.status(response.status).send(response.data);
    } catch (error) {
      if (error.response) {
        const status = error.response.status;
        const upstreamData = error.response.data;
        if (status >= 500) {
          console.error('Member API request failed:', {
            method: method.toUpperCase(),
            status,
          });
          const message = upstreamData && typeof upstreamData === 'object'
            ? upstreamData.message || upstreamData.detail || upstreamData.error
            : null;
          return res.status(status).json({
            message: typeof message === 'string' && message.length <= 500
              ? message
              : `Member API returned an error (${status}).`,
          });
        }
        return res.status(status).send(upstreamData);
      }
      console.error('Member API connection failed:', {
        method: method.toUpperCase(),
        code: error.code || 'UNKNOWN',
      });
      return res.status(502).json({
        message: `Could not connect to the member API${error.code ? ` (${error.code})` : ''}.`,
      });
    }
  }

  router.get('/', (req, res) => forward(req, res, 'get', membersUrl));
  router.get('/me', (req, res) => forward(req, res, 'get', `${membersUrl}/me`));
  router.get('/me/profile', (req, res) => forward(req, res, 'get', `${membersUrl}/me/profile`));
  router.get('/:id', (req, res) => forward(req, res, 'get', `${membersUrl}/${encodeURIComponent(req.params.id)}`));
  router.put('/:id', (req, res) => forward(req, res, 'put', `${membersUrl}/${encodeURIComponent(req.params.id)}`));
  router.delete('/:id', (req, res) => forward(req, res, 'delete', `${membersUrl}/${encodeURIComponent(req.params.id)}`));
  return router;
};
