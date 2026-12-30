const { createProxyMiddleware } = require("http-proxy-middleware");

module.exports = function configureProxy(app) {
  const apiGatewayUrl = process.env.API_GATEWAY_URL;
  if (apiGatewayUrl) {
    app.use(createProxyMiddleware("/api", {
      target: apiGatewayUrl,
      changeOrigin: true,
    }));
  }

  app.use(
  "/realms",
  createProxyMiddleware({
    target: process.env.KEYCLOAK_BASE_URL || "http://localhost:8080",
    changeOrigin: true,
  }),
);
};
