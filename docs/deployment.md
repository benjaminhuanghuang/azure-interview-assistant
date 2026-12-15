# Deployment

How `apps/web` and `apps/api` actually get deployed. `azd` only provisions
infra (`azd provision`) — it does not build or push images (see `azure.yaml`
and [docs/architecture.md](architecture.md)'s deployment roadmap for why).
App code ships via GitHub Actions: build → push to GitHub Container
Registry (ghcr.io) → `az containerapp update`.

## GitHub Actions OIDC identity

For `.github/workflows/deploy-web.yml` / `deploy-api.yml` to run
`az containerapp update`, they authenticate to Azure with OIDC — no stored
secret. Set up once, via `az` CLI (not `azd pipeline config`, since this
project's deploy path doesn't go through `azd deploy`):

1. **App registration** — `az ad app create --display-name
   "github-actions-azure-interview-assistant"` → `appId`
   `6c9aa4fb-d097-4f97-9cb2-a838e3b37502`
2. **Service principal** — `az ad sp create --id <appId>` → principal id
   `6e914314-8f91-41c7-833f-22f670b166cc`. Role assignments attach here, not
   to the app registration.
3. **Federated identity credential** — trusts OIDC tokens only from this
   repo's `main` branch:

   ```json
   {
     "name": "github-main-branch",
     "issuer": "https://token.actions.githubusercontent.com",
     "subject": "repo:benjaminhuanghuang@13954047/azure-interview-assistant@1496838109:ref:refs/heads/main",
     "audiences": ["api://AzureADTokenExchange"]
   }
   ```

   A token signed for any other repo or branch is rejected — this is the
   actual security boundary, not the client ID.

   **Note on the `subject` format:** GitHub's OIDC tokens for this
   account/repo include immutable owner/repo IDs (`@13954047`,
   `@1496838109`), not just the plain names. The credential was first
   created with the plain-name subject
   (`repo:benjaminhuanghuang/azure-interview-assistant:ref:refs/heads/main`),
   which made `azure/login` fail with `AADSTS700213: No matching federated
   identity record found` — the actual token's `sub` claim didn't match
   what Azure had on file. Fixed via `az ad app federated-credential
   update --id <appId> --federated-credential-id github-main-branch
   --parameters '{"subject": "repo:<owner>@<ownerId>/<repo>@<repoId>:ref:refs/heads/main"}'`.
   If this repo is ever renamed or transferred, the IDs stay the same (that's
   the point — this format survives renames), but if it's deleted and
   recreated from scratch, the new repo gets new IDs and this credential
   needs updating again.
4. **Role assignment** — `Container Apps Contributor` (least-privilege
   built-in role; can't touch Cosmos/Storage/anything else), scoped to the
   `rg-dev` resource group only, not the subscription.

## GitHub repo variables (one-time, done by the repo owner)

Set in **Settings → Secrets and variables → Actions → Variables** (not
Secrets — none of these are credentials by themselves; without the
federated-credential trust relationship above, knowing them grants nothing):

| Variable | Value |
| --- | --- |
| `AZURE_CLIENT_ID` | `6c9aa4fb-d097-4f97-9cb2-a838e3b37502` |
| `AZURE_TENANT_ID` | `abc5313b-0ff0-41dc-a0e0-7c445711da40` |
| `AZURE_SUBSCRIPTION_ID` | `5c198ecc-dad7-4f48-a13d-1c0d764f0810` |
| `AZURE_RESOURCE_GROUP` | `rg-dev` |
| `AZURE_API_CONTAINER_APP_NAME` | `ca-api-j2lyjh7gxdb6i` |
| `AZURE_WEB_CONTAINER_APP_NAME` | `ca-web-j2lyjh7gxdb6i` |

The last three will change if the environment is ever re-provisioned from
scratch (the `<token>` suffix is random per deployment) — re-check
`azd env get-values` / `docs/azure-resources.md` if deploys start failing
with a "resource not found" error.

## ghcr.io package visibility (manual, one-time, after the first successful deploy)

A package pushed to ghcr.io via `GITHUB_TOKEN` is **private by default**,
even though this repo is public. Container Apps pulls with no credentials
at all, so the package must be made **public** or every pull will fail:

1. After the first `deploy-api`/`deploy-web` workflow run succeeds, go to
   the repo's GitHub page → **Packages** (right sidebar) →
   `azure-interview-assistant-api` (and `-web`)
2. Package settings → **Change visibility** → Public

This only needs doing once per package — it isn't recreated on later pushes.

## Verifying a deploy

1. Push a change under `apps/api/**` or `apps/web/**` (or `packages/shared_py/**`
   for api) to `main`, or trigger the workflow manually from the Actions tab
2. Watch the run: checkout → ghcr.io login → build/push → `azure/login` (OIDC)
   → `az containerapp update`
3. `curl https://<app>.<...>.canadacentral.azurecontainerapps.io/health` (api)
   or open the web URL — see `azd env get-values` for the exact hostnames
