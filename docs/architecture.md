# Architecture

See the root [README.md](../README.md) for the feature list, tech stack, and
budget constraints. This file is a placeholder for a deeper architecture
write-up (request flow, async pipeline sequence, data model) as the project
takes shape.

## Azure deployment roadmap

`infra/` is being built in phases rather than all at once, so each `azd up`
is easy to debug:

- **Phase 1 (current):** walking skeleton — ACR, Container Apps Environment,
  `web` and `api` deployed as real Container Apps reachable over HTTPS, plus
  Cosmos DB and Blob Storage accounts provisioned (Managed Identity RBAC, no
  keys/connection strings anywhere). No app code calls Cosmos/Storage yet.
  The `pipeline` service is commented out of `azure.yaml` until Phase 3.
- **Phase 2:** Key Vault; wire `apps/api` to actually read/write Cosmos and
  Storage (`cosmos_repository.py`, `blob_repository.py`, `config.py`).
  Also observability: wire OpenTelemetry into `apps/api/app/core/telemetry.py`
  (App Insights traces per request/LLM call) and add Diagnostic Settings on
  the Cosmos and Storage resources forwarding to the Log Analytics workspace,
  so infra-level errors/throttling are queryable in the same place as app
  traces — right now debugging only has raw Container App stdout/stderr logs
  to go on.
- **Phase 3:** Service Bus, Web PubSub, Azure OpenAI, Azure Speech; bring the
  `pipeline` worker back into `azure.yaml` as an event-driven ACA Job; dead-letter
  handling.
- **Phase 4:** `azd pipeline config` for GitHub Actions OIDC; uncomment the
  real deploy steps in `.github/workflows/*.yml`.
