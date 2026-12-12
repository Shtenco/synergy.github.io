// Public browser configuration only. Never commit a token, client secret, or API key here.
window.SYNERGY_CENTER_CONFIG = Object.freeze({
  // Leave empty for a same-origin reverse proxy mounted on sinergychain.asia.
  apiBase: "",
  mcpPath: "/mcp",
  resource: "https://sinergychain.asia/mcp",
  // Fill from the verified production identity provider when its public SPA client exists.
  // The API independently requires the configured exact chief-admin subject and system_admin role.
  oidc: Object.freeze({
    issuer: "https://sinergychain.asia/centerid",
    clientId: "synergy-center-ui",
    redirectUri: "https://sinergychain.asia/command-center/",
    scope: "openid profile groups",
    // Optional override if the provider's discovery document is hosted at a nonstandard URL.
    discoveryUrl: "",
  }),
});
