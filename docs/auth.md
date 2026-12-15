# Auth

## Why not Entra External ID

Originally designed around Microsoft Entra External ID (CIAM) — see git history for that design if useful context. Abandoned: creating a CIAM tenant is the ARM resource `Microsoft.AzureActiveDirectory/ciamDirectories`, and this subscription's region-restriction policy (`sys.regionrestriction`, allowed locations `belgiumcentral`/`swedencentral`/`canadacentral`/`francecentral`/`denmarkeast`) rejects it no matter which of the 4 `location` values the resource type accepts (`United States`/`Europe`/`Asia Pacific`/`Australia`) — none of those strings match any allowed region slug, confirmed via `az policy assignment list` and two failed deployment attempts. Not fixable by picking a different value; would need Azure support to add a region, or a different subscription.

Replaced with Google OAuth instead — see below.

**The architectural consequence of that swap, stated plainly before the rest of this doc gets into implementation detail**: the core of the Entra design was that the api never had to share any secret with web — it could verify a token entirely on its own using Entra's public key, because Entra could issue a JWT whose `aud` claim pointed at the api. That only works because Entra is willing to issue a JWT scoped to a third-party audience. Google's OAuth access token is an opaque string, not a JWT at all — there is nothing for the api to independently verify with a JWKS the way it could with Entra.

So the real design had to become: **web signs its own JWT and hands it to the api; the api verifies it with a secret both sides share (HS256)** — not "the api independently verifies a token a third party signed" (RS256 + JWKS). This is a genuine step down in the security model (from "zero shared secret" to "web and api share one secret"), but there's no cleaner option once the identity provider is Google instead of Entra. See "Why a shared secret" under Backend below for the fuller tradeoff.

## Frontend

Done directly in Next.js; the api never participates in the login flow — this is the standard pattern for a Next.js + separate backend architecture (the BFF pattern). This part didn't change when the provider did.

Division of responsibility:

- **Next.js (web)** acts as the OAuth client: it drives the whole login redirect/callback/token-acquisition flow (via Auth.js's Google provider). This happens on Next.js's **server side** (a Route Handler), not in client-side browser JS — this project's `web` runs as a real Node server inside a Container App (`host: containerapp`), not a static export, so it has server-side capability to use.
- **FastAPI (api)** is purely a "resource server". It has no concept of login and never handles a redirect — it does exactly one thing: on each request, check `Authorization: Bearer <token>`, verify the JWT's signature/`iss`/`aud`, and read the role claims out of it to make an authorization decision. That's what [apps/api/app/core/auth.py](../apps/api/app/core/auth.py) implements.

## Auth.js

Best choice: Auth.js (next-auth v5) with its built-in `Google` provider.

Reasoning:

1. It's an officially maintained provider with minimal config — just a client ID/secret pair, no hand-rolled OAuth authorization-code exchange.
2. The security-sensitive details are handled by Auth.js internally: PKCE, CSRF state validation, session cookie encryption, token refresh — these are exactly the parts of an auth flow most prone to bugs. This project's learning value should go toward Azure/IaC practices, not reinventing an auth protocol.
3. Native App Router support: there's an official integration pattern for Next.js App Router (`proxy.ts` + Route Handler) that maps directly onto `apps/web`'s existing structure.
4. Only Google is wired up for now (`apps/web/auth.ts`'s `providers: [Google]`) — adding another provider later is one more array entry, not a redesign.

```sh
npm install next-auth@beta jose
```

`jose` is for signing the api token (see "Backend" below) — it's already a transitive dependency of `next-auth`, added explicitly since `auth.ts`/`lib/api-token.ts` import it directly rather than relying on it staying a transitive dep by accident.

## Why not MSAL.js

Why not have the browser talk to an IdP directly with a client-side SDK and call the api with the token straight from client-side code (a pure SPA pattern): the access token would end up sitting in the browser (localStorage, or JS-accessible memory), which is a bigger XSS exposure — and Next.js App Router already has server-side capability, so there's no reason to give up that layer of protection. (This reasoning predates the Entra→Google switch and still applies unchanged.)

## Workflow

1. User clicks "Continue with Google" on `/login` → Next.js server redirects the browser to Google's sign-in page.
2. User signs in; Google redirects the browser back to Next.js's callback route (still handled server-side, at `/api/auth/callback/google`).
3. Next.js server exchanges the authorization code for tokens with the provider (server-to-server; the client secret stays on the Next.js server, never sent to the browser).
4. Next.js stores its own session as an httpOnly cookie (JWT strategy, encrypted with `AUTH_SECRET`) and returns that to the browser. The browser never sees the provider's own access token.
5. When web needs to call the api, Next.js server-side code calls [`getApiToken()`](../apps/web/lib/api-token.ts), which reads the current session and **mints a new, separate JWT** (signed with `API_JWT_SECRET`, 5-minute expiry, `aud: "interview-assistant-api"`, `iss: "interview-assistant-web"`), then attaches it as `Authorization: Bearer ...`.
6. FastAPI validates that minted token against the same shared secret; it never sees a Google token at all.

Because the browser never calls the api directly — every call is proxied through the Next.js server — the api doesn't need `CORSMiddleware` for these authenticated calls. CORS only becomes relevant if some endpoint is ever meant to be called straight from browser JS on a different origin, which isn't the design here.

## Backend

What [apps/api/app/core/auth.py](../apps/api/app/core/auth.py) does (implemented):

1. A FastAPI dependency, `get_current_user`: parses the `Authorization: Bearer <token>` header, verifies the signature against the **shared secret** (`AUTH_API_JWT_SECRET`, HS256 — not a public JWKS/RS256, see "Why a shared secret" below), `iss`, `aud`, and expiry; any failure raises a 401.
2. Reads `sub` (the user's stable id — the OAuth provider's user id, carried through unchanged from Auth.js's own `token.sub`) and `roles` out of the verified claims.
3. Role checks go through a second dependency, `require_role("admin")`, applied to routes that need admin access (the router in `admin.py`).
4. The api is fully stateless — every request verifies its own token independently, with no server-side session — which is also why the Container App can safely run with `minReplicas: 0` (scale-to-zero).

**Why a shared secret instead of the original zero-shared-secret design**: Entra would have issued a JWT the api could verify entirely on its own, against Entra's public JWKS — no secret shared between web and api at all. Google doesn't give web a JWT meant for a third-party audience (its access token is an opaque string), so there's nothing for the api to verify independently. Instead, web itself becomes the token issuer: it mints a short-lived, purpose-built JWT after confirming the user via Google, and api trusts it because both sides hold `API_JWT_SECRET`. This is a real step down in the security model (a leaked `API_JWT_SECRET` lets anyone mint valid api tokens, whereas a leaked Entra JWKS endpoint is public anyway and leaks nothing) — acceptable here because both services deploy from the same repo/pipeline and the secret can later move into Key Vault (Phase 2, see [docs/architecture.md](architecture.md)) with RBAC-scoped access instead of a plain env var.

Configuration: [`app/core/config.py`](../apps/api/app/core/config.py) reads `AUTH_API_JWT_SECRET` from the environment — must be the exact same value as `apps/web`'s `API_JWT_SECRET`.

## Roles, without Entra App Roles

Google has no equivalent of Entra's App Roles — there's no "assign this signed-in user the admin role" step built into the provider. For now, [`auth.ts`](../apps/web/auth.ts) checks the signed-in user's email against a comma-separated `ADMIN_EMAILS` env var and puts `roles: ["admin"]` or `["user"]` into the session/JWT accordingly. This is a placeholder, not a final design: it means granting/revoking admin requires an env var change (and a redeploy) rather than a UI action. Once `apps/api/app/repositories/cosmos_repository.py` exists, move this to a real lookup — a `role` field on the Cosmos `users` document, settable by an existing admin through the admin UI — and drop the env var.

## User profile

- The Cosmos DB `users` container's (partition key `/id`) `id` should be the JWT's `sub` directly — don't generate a separate UUID and maintain a mapping.
- On first sign-in (after `auth.py` has verified the token), if no document exists yet for that `sub` in Cosmos, create one from the `email`/`name` claims (just-in-time provisioning) — no separate registration API needed.
- Once the role lookup above moves to Cosmos, the `users` document becomes the actual source of truth for `admin`/`user` — until then, `ADMIN_EMAILS` is.
