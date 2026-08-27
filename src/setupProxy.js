const { createProxyMiddleware } = require("http-proxy-middleware");

module.exports = function configureProxy(app) {
  app.use(
    "/realms",
    createProxyMiddleware({
      target: "http://localhost:8080",
      changeOrigin: true,
    }),
  );
};
