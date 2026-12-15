# Auth

## Entra External ID

- Create a separate Entra External ID (CIAM) tenant, distinct from the workforce tenant already in use (`abc5313b-...`, see [docs/deployment.md](deployment.md)) — External ID is for end-user sign-up/sign-in, the workforce tenant is for internal service identities (that's the tenant the GitHub Actions OIDC federated credential already uses).
- Use Entra External ID's **User flow** (Sign up and sign in) to define the sign-up/sign-in pages and the fields collected (email, display name) — no custom login page to build.
- **Two App Registrations are needed in the External ID tenant, not one:**
  - **`web` app registration** — the OAuth client Auth.js uses to drive the login flow. Its redirect URI allowlist needs both the prod domain and the local `http://localhost:3000/api/auth/callback/microsoft-entra-id` (Auth.js's default callback path).
  - **`api` app registration** — exposes the backend as an API (Application ID URI, e.g. `api://<api-client-id>`) with a scope such as `access_as_user`. The `web` app registration requests that scope when it signs in a user, which makes the resulting access token's `aud` claim equal to the `api` app's Application ID URI — that's the value `AUTH_ENTRA_CLIENT_ID` (see [config.py](../apps/api/app/core/config.py)) must hold, and what `auth.py` validates against. Using the `web` app's client ID as the audience instead would be wrong — the api must only accept tokens minted for itself.
- Roles use Entra's **App Roles**: define `user`/`admin` in the `api` app registration's manifest and assign them to users. The role is signed into the JWT as the `roles` claim — the api reads that claim directly for RBAC instead of keeping a separate permissions table in Cosmos, which would risk drifting out of sync.

## Frontend

Done directly in Next.js; the api never participates in the login flow — this is the standard pattern for a Next.js + separate backend architecture (the BFF pattern).

Division of responsibility:

- **Next.js (web)** acts as the OAuth client: it drives the whole login redirect/callback/token-acquisition flow (via Auth.js's Microsoft Entra ID provider, or `@azure/msal-node` directly). This happens on Next.js's **server side** (a Route Handler), not in client-side browser JS — this project's `web` runs as a real Node server inside a Container App (`host: containerapp`), not a static export, so it has server-side capability to use.
- **FastAPI (api)** is purely a "resource server". It has no concept of login and never handles a redirect — it does exactly one thing: on each request, check `Authorization: Bearer <token>`, verify the JWT's signature/`iss`/`aud`, and read the role claims out of it to make an authorization decision. That's what [apps/api/app/core/auth.py](../apps/api/app/core/auth.py) implements.

## Auth.js

Best choice: Auth.js (next-auth v5) with the Microsoft Entra ID provider, not `@azure/msal-node` directly.

Reasoning:

1. Auth.js officially maintains a Microsoft Entra ID provider (renamed in v5; it used to be called `AzureAD`) with native support for the CIAM/External ID authority format — configuration is minimal: `clientId`, `clientSecret`, `issuer`/authority URL, no hand-rolled OAuth authorization-code exchange.
2. The security-sensitive details are handled by Auth.js internally: PKCE, CSRF state validation, session cookie encryption, token refresh — these are exactly the parts of an auth flow most prone to bugs. Hand-writing that layer on top of bare `msal-node` is a lot of work, and a missed edge case there is a real security vulnerability, not a worthwhile place to "learn the internals." This project's learning value should go toward Azure/IaC practices, not reinventing an auth protocol.
3. Native App Router support: there's an official integration pattern for Next.js App Router (middleware + Route Handler) that maps directly onto `apps/web`'s existing structure.
4. It's the mainstream community choice, so a real problem is easy to search for; a hand-rolled `msal-node` setup that breaks is largely on you to debug from source.

How to adopt it:

```sh
npm install next-auth@beta
```

Use the `MicrosoftEntraID` provider, point `issuer` at the Entra External ID tenant's CIAM endpoint, and use the JWT session strategy (no extra database needed to store sessions).

## Why not MSAL.js

Why not have the browser talk to Entra directly with MSAL.js (Microsoft Authentication Library for JavaScript) and call the api with the token straight from client-side code (a pure SPA pattern): the access token would end up sitting in the browser (localStorage, or JS-accessible memory), which is a bigger XSS exposure — and Next.js App Router already has server-side capability, so there's no reason to give up that layer of protection.

## Workflow

1. User clicks sign in on web → Next.js server redirects the browser to the Entra External ID sign-in page.
2. User signs in; Entra redirects the browser back to Next.js's callback route (still handled server-side).
3. Next.js server exchanges the authorization code for tokens with Entra (server-to-server; the client secret stays on the Next.js server, never sent to the browser).
4. Next.js stores the session as its own httpOnly cookie and returns that to the browser (the browser never gets the raw access token, which protects it from being stolen via XSS).
5. When web needs to call the api, Next.js server-side code (a Server Action / Route Handler) reads the access token out of the session and attaches `Authorization: Bearer ...` when calling FastAPI.
6. FastAPI only validates whether that token is legitimate; it doesn't care how it was obtained.

Because the browser never calls the api directly — every call is proxied through the Next.js server — the api doesn't need `CORSMiddleware` for these authenticated calls. CORS only becomes relevant if some endpoint is ever meant to be called straight from browser JS on a different origin, which isn't the design here.

## Backend

What [apps/api/app/core/auth.py](../apps/api/app/core/auth.py) does (implemented):

1. Fetch the Entra External ID tenant's OIDC discovery document (`.well-known/openid-configuration`) to get the JWKS URI, rather than hardcoding it; `PyJWT`'s `PyJWKClient` (the `pyjwt[crypto]` extra, which pulls in `cryptography` for RS256) then caches and rotates the actual signing keys itself.
2. A FastAPI dependency, `get_current_user`: parses the `Authorization: Bearer <token>` header, verifies signature, `iss`, `aud` (must equal the `api` app registration's Application ID URI — see the Entra External ID section above), and expiry; any failure raises a 401.
3. Reads `oid` (the user's stable, immutable identifier) and `roles` (the App Roles claim from above) out of the verified claims.
4. Role checks go through a second dependency, `require_role("admin")`, applied to routes that need admin access (the router in `admin.py`).
5. The api is fully stateless — every request verifies its own token independently, with no server-side session — which is also why the Container App can safely run with `minReplicas: 0` (scale-to-zero).

Configuration: [`app/core/config.py`](../apps/api/app/core/config.py) reads `AUTH_ENTRA_TENANT_ID` and `AUTH_ENTRA_CLIENT_ID` from the environment (the latter must be the `api` app registration's Application ID URI, not the `web` app's client ID). Not yet wired into Key Vault — see the Phase 2 note in [docs/architecture.md](architecture.md).

## User profile

- The Cosmos DB `users` container's (partition key `/id`) `id` is the JWT's `oid` directly — don't generate a separate UUID and maintain a mapping.
- On first sign-in (after `auth.py` has verified the token), if no document exists yet for that `oid` in Cosmos, create one from the `email`/`name` claims (just-in-time provisioning) — no separate registration API needed.
- The `admin`/`user` role itself is never stored in Cosmos — the source of truth is the `roles` claim Entra signs into the JWT via App Roles. The `users` document in Cosmos only stores business profile data (display name, avatar, etc.), never a duplicate copy of permissions.
