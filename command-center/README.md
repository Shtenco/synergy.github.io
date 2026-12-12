# SYNERGY Command Center — portal page

This static portal route is `/command-center/`. It uses the shared portal theme, navigation and theme switcher. Its dashboard gets private data only from the isolated META-API Command Center service.

## Public configuration

Edit `config.js` only with public browser settings:

- `apiBase`: empty for a same-origin reverse proxy to the Command Center API. The page rejects every cross-origin API URL before it attaches the bearer token.
- `mcpPath`: `/mcp` at the public HTTPS MCP resource URL.
- `resource`: the MCP resource identifier expected by OAuth.
- `oidc.issuer`, public `clientId`, and exact `redirectUri`: provisioned by the verified identity provider.
- `oidc.scope`: provider-approved scopes, default `openid profile center:admin`.

Never add a client secret, bearer token, GitHub token, Oracle credential or any other secret. The login uses Authorization Code + PKCE S256. It checks discovery issuer consistency; access tokens stay in page memory and are lost on reload. PKCE state/verifier alone use short-lived session storage during redirect. The API still performs all authorization checks and only admits the exact server-configured `sub` with `system_admin`.

The identity provider must register the public client and redirect URI, permit browser-based PKCE/token exchange, issue the API's exact audience and role claim, and assign the main administrator's unique subject. Until values are verified and entered, SSO intentionally reports unconfigured.

## UI capabilities

- Verified snapshot assets, metrics, dependencies, freshness and current alerts.
- Repository inventory limited to repositories visible to the configured GitHub read identity; incomplete or missing API permissions stay explicit.
- Integration status for GitHub, GitHub Actions, site APIs, Oracle, OpenAI MCP and the catalog of development/SEO/SMM/video/Reels/AI-generation products. Catalog categories are not live SaaS connections.
- Local alert acknowledgement with a second click that appends actor/time to the center ledger, without changing the alert source.
- Typed action proposals and audit history. A separate confirmation button can dispatch only the configured GitHub workflow/ref allowlist. A proposal itself does not call GitHub.

The UI cannot protect the site by itself. Keep the API's fail-closed OIDC gate, exact host/origin checks, same-origin HTTPS routing and the designated-admin role assignment. Deployment and API settings are documented in the companion `synergy_meta_api` repository under `docs/CENTER_API.md`, `docs/CENTER_DEPLOYMENT.md` and `docs/CENTER_ROADMAP.md`.
