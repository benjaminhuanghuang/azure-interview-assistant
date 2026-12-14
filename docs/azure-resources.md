# Azure Resources

Tracks every Azure resource this project provisions, for review/cleanup later. Update this file whenever `azd provision` actually creates or changes something — it should reflect what's really in the subscription, not just what the Bicep says should be there.

**Environment:** `dev` — subscription `5c198ecc-dad7-4f48-a13d-1c0d764f0810` ("Azure for Students"), region `canadacentral`. (`westus2` was tried first but is blocked by a subscription-level allowed-regions policy — this subscription is restricted to `belgiumcentral`, `swedencentral`, `canadacentral`, `francecentral`, `denmarkeast`.)

**Status:** not yet provisioned. `azd env new dev` has been run (sets `AZURE_ENV_NAME`/`AZURE_LOCATION`/`AZURE_SUBSCRIPTION_ID` locally); `azd provision` has not.

## Planned resources (Phase 1)

| Resource | Type | Defined in | Name pattern | Notes |
| --- | --- | --- | --- | --- |
| Resource group | `Microsoft.Resources/resourceGroups` | `infra/main.bicep` | `rg-dev` | Everything below lives inside it |
| Log Analytics workspace | `Microsoft.OperationalInsights/workspaces` | `infra/modules/monitor.bicep` | `log-<token>` | 30-day retention, within the free 31-day window |
| Application Insights | `Microsoft.Insights/components` | `infra/modules/monitor.bicep` | `appi-<token>` | Workspace-based, billed through the Log Analytics workspace above |
| Container Registry | `Microsoft.ContainerRegistry/registries` | `infra/modules/container-apps.bicep` | `acr<token>` | Basic SKU, admin user disabled |
| Container Apps environment | `Microsoft.App/managedEnvironments` | `infra/modules/container-apps.bicep` | `cae-<token>` | |
| Managed identity (api) | `Microsoft.ManagedIdentity/userAssignedIdentities` | `infra/modules/container-app.bicep` (via `api` module call) | `id-ca-api-<token>` | Gets AcrPull + (later) Cosmos/Storage data-plane roles |
| Managed identity (web) | `Microsoft.ManagedIdentity/userAssignedIdentities` | `infra/modules/container-app.bicep` (via `web` module call) | `id-ca-web-<token>` | Gets AcrPull only, for now |
| Container App (api) | `Microsoft.App/containerApps` | `infra/modules/container-app.bicep` (via `api` module call) | `ca-api-<token>` | Placeholder image until `azd deploy api` |
| Container App (web) | `Microsoft.App/containerApps` | `infra/modules/container-app.bicep` (via `web` module call) | `ca-web-<token>` | Placeholder image until `azd deploy web` |
| Cosmos DB account | `Microsoft.DocumentDB/databaseAccounts` | `infra/modules/cosmos.bicep` | `cosmos-<token>` | Free tier, `disableLocalAuth: true` — no keys |
| Cosmos SQL database | `.../sqlDatabases` | `infra/modules/cosmos.bicep` | `interview-assistant` | |
| Cosmos containers | `.../sqlDatabases/containers` | `infra/modules/cosmos.bicep` | `users`, `sessions` | |
| Storage account | `Microsoft.Storage/storageAccounts` | `infra/modules/storage.bicep` | `st<token>` | `allowSharedKeyAccess: false` — no keys |
| Blob container | `.../blobServices/containers` | `infra/modules/storage.bicep` | `recordings` | |

`<token>` = `uniqueString(subscription().id, environmentName, location)` — same value across all modules in one deployment, filled in with the real suffix once provisioned.

## Not yet created (later phases — see [docs/architecture.md](architecture.md))

Key Vault, Service Bus, Web PubSub, Azure OpenAI, Azure Speech, the `pipeline` Container App/Job.

## Actual resources (fill in after `azd provision`)

_(empty until the first successful provision — then list real resource names, IDs, and the date provisioned)_
