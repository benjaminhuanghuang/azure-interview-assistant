# Azure Resources

Tracks every Azure resource this project provisions, for review/cleanup later. Update this file whenever `azd provision` actually creates or changes something — it should reflect what's really in the subscription, not just what the Bicep says should be there.

**Environment:** `dev` — subscription `5c198ecc-dad7-4f48-a13d-1c0d764f0810` ("Azure for Students"), region `canadacentral`. (`westus2` was tried first but is blocked by a subscription-level allowed-regions policy — this subscription is restricted to `belgiumcentral`, `swedencentral`, `canadacentral`, `francecentral`, `denmarkeast`.)

**Status:** fully provisioned 2026-12-14. Cosmos DB's free-tier capacity was unavailable in `canadacentral` (`ServiceUnavailable`, twice, after deleting the failed account each time) — its account now lives in `swedencentral` instead (`cosmosLocation` param in `infra/modules/cosmos.bicep`, passed from `infra/main.bicep`), everything else stays in `canadacentral`.

**Registry change (done 2026-12-14):** switched the image registry from Azure Container Registry (no free tier) to public images on GitHub Container Registry (ghcr.io, free) — see [docs/architecture.md](architecture.md) Phase 1/4. ACR, its `AcrPull` role assignments, and the `registries` block on both Container Apps are gone, confirmed via `az containerapp show ... --query properties.configuration.registries` returning empty on both.

## Planned resources (Phase 1)

| Resource | Type | Defined in | Name pattern | Notes |
| --- | --- | --- | --- | --- |
| Resource group | `Microsoft.Resources/resourceGroups` | `infra/main.bicep` | `rg-dev` | Everything below lives inside it |
| Log Analytics workspace | `Microsoft.OperationalInsights/workspaces` | `infra/modules/monitor.bicep` | `log-<token>` | 30-day retention, within the free 31-day window |
| Application Insights | `Microsoft.Insights/components` | `infra/modules/monitor.bicep` | `appi-<token>` | Workspace-based, billed through the Log Analytics workspace above |
| Container Apps environment | `Microsoft.App/managedEnvironments` | `infra/modules/container-apps.bicep` | `cae-<token>` | No Container Registry: images are public on ghcr.io, pulled with no registry credentials at all |
| Managed identity (api) | `Microsoft.ManagedIdentity/userAssignedIdentities` | `infra/modules/container-app.bicep` (via `api` module call) | `id-ca-api-<token>` | Only for (later) Cosmos/Storage data-plane roles — no longer needs AcrPull |
| Managed identity (web) | `Microsoft.ManagedIdentity/userAssignedIdentities` | `infra/modules/container-app.bicep` (via `web` module call) | `id-ca-web-<token>` | Unused for now (kept for parity/future RBAC needs) |
| Container App (api) | `Microsoft.App/containerApps` | `infra/modules/container-app.bicep` (via `api` module call) | `ca-api-<token>` | Placeholder image until GitHub Actions pushes a real one to ghcr.io and runs `az containerapp update` |
| Container App (web) | `Microsoft.App/containerApps` | `infra/modules/container-app.bicep` (via `web` module call) | `ca-web-<token>` | Same as above |
| Cosmos DB account | `Microsoft.DocumentDB/databaseAccounts` | `infra/modules/cosmos.bicep` | `cosmos-<token>` | Free tier, `disableLocalAuth: true` — no keys. Lives in `swedencentral`, not the shared `canadacentral` (see below) |
| Cosmos SQL database | `.../sqlDatabases` | `infra/modules/cosmos.bicep` | `interview-assistant` | |
| Cosmos containers | `.../sqlDatabases/containers` | `infra/modules/cosmos.bicep` | `users`, `sessions` | |
| Storage account | `Microsoft.Storage/storageAccounts` | `infra/modules/storage.bicep` | `st<token>` | `allowSharedKeyAccess: false` — no keys |
| Blob container | `.../blobServices/containers` | `infra/modules/storage.bicep` | `recordings` | |

`<token>` = `uniqueString(subscription().id, environmentName, location)` — same value across all modules in one deployment, filled in with the real suffix once provisioned.

## Not yet created (later phases — see [docs/architecture.md](architecture.md))

Key Vault, Service Bus, Web PubSub, Azure OpenAI, Azure Speech, the `pipeline` Container App/Job.

## Actual resources

As of 2026-12-14, in `rg-dev` (`canadacentral` unless noted), token suffix `j2lyjh7gxdb6i`:

| Resource | Name | Status |
|---|---|---|
| Log Analytics workspace | `log-j2lyjh7gxdb6i` | created |
| Application Insights | `appi-j2lyjh7gxdb6i` | created |
| Container Apps environment | `cae-j2lyjh7gxdb6i` | created |
| Managed identity (api) | `id-ca-api-j2lyjh7gxdb6i` | created |
| Managed identity (web) | `id-ca-web-j2lyjh7gxdb6i` | created |
| Container App (web) | `ca-web-j2lyjh7gxdb6i` | created, placeholder image — `SERVICE_WEB_ENDPOINT_URL` in `azd env get-values` |
| Container App (api) | `ca-api-j2lyjh7gxdb6i` | created, placeholder image — `SERVICE_API_ENDPOINT_URL` in `azd env get-values` |
| Storage account | `stj2lyjh7gxdb6i` | created |
| Blob container | `recordings` (in `stj2lyjh7gxdb6i`) | created |
| Cosmos DB account | `cosmos-j2lyjh7gxdb6i` | created **in `swedencentral`**, after 2 failed attempts in `canadacentral` (deleted each time) |
| Cosmos SQL database | `interview-assistant` | created |
| Cosmos containers | `users`, `sessions` | created |

Next: build+push to ghcr.io and `az containerapp update --image ...` to replace the placeholder images with the real `apps/web` / `apps/api` builds (see [docs/architecture.md](architecture.md) Phase 1/4).
