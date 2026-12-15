# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Interview Assistant: an AI voice-interview practice app running on Azure. See [README.md](README.md) for the full feature list and tech stack, and [docs/folder structure.md](docs/folder%20structure.md) for the directory layout and rationale.

**Current state: mostly scaffold.** `apps/api/app/**` (routers, services, repositories) and `workers/pipeline/handlers/**` are stub files with no logic. Under `infra/modules/`, `monitor.bicep`, `container-apps.bicep`, `container-app.bicep`, `cosmos.bicep`, and `storage.bicep` are implemented (Phase 1 of the deployment roadmap below); `keyvault.bicep`, `servicebus.bicep`, `webpubsub.bicep`, `openai.bicep`, and `speech.bicep` are still `// TODO` stubs for later phases. Don't assume any endpoint, handler, or Azure resource is implemented until you've checked the file's actual contents.

All file content in this repo (code, comments, docs, commit messages) is written in English, regardless of what language the conversation is in.

This project's primary purpose is learning Azure/IaC best practices, not shipping fast. When there's a tradeoff between the simplest thing that works and the idiomatic/production pattern (e.g. a reusable Bicep module vs. two copy-pasted resource blocks), prefer the latter and explain why — see `infra/modules/container-app.bicep` for the precedent.

## Repository layout

This is a monorepo with three independently deployed services, wired together by `azure.yaml` (the `azd` project file) and provisioned by the Bicep modules under `infra/modules/` (one file per Azure resource):

- `apps/web` — Next.js 16 (App Router) frontend, deployed to Azure Container Apps.
- `apps/api` — FastAPI backend, deployed to Azure Container Apps, scale-to-zero.
- `workers/pipeline` — the async scoring pipeline. Deployed as an event-driven ACA Job (or Azure Functions), not a long-running service: it's triggered by a Service Bus message, runs once (`transcribe → score → write back to Cosmos → push progress via Web PubSub`), and exits. This is why it's a separate deployable from `apps/api` rather than a background thread inside it.
- `packages/shared_py` — Cosmos document schema and the scoring rubric/prompt templates, imported by both `apps/api` and `workers/pipeline` so the two sides can't drift apart on data shape or prompts.

## Commands

### Frontend (`apps/web`)

```sh
cd apps/web
npm install
npm run dev      # Turbopack dev server
npm run build
npm run lint
```

UI components come from shadcn/ui (Radix base, Nova/Lucide preset, Tailwind v4 — see `apps/web/components.json`). Add a new component with:

```sh
npx shadcn@latest add <component>
```

### Backend API (`apps/api`)

No virtualenv or lockfile exists yet. Install from `pyproject.toml` and run with uvicorn (matches `apps/api/Dockerfile`):

```sh
cd apps/api
pip install -e .
uvicorn app.main:app --reload --env-file .env   # --env-file loads AUTH_API_JWT_SECRET etc., see docs/auth.md
pytest   # testpaths = ["tests"], currently empty
```

### Pipeline worker (`workers/pipeline`)

```sh
cd workers/pipeline
pip install -e .
python main.py
```

### Infra (`azd`)

Neither `az` nor `azd` is installed by default — `brew install azure-cli azd`, then `az login` and `azd auth login` before the first `azd up`.

```sh
azd env new dev        # first time only
azd up                  # provision + deploy
azd deploy <service>    # web | api — one service only (pipeline isn't deployable yet, see below)
azd pipeline config      # wires up GitHub Actions OIDC federated credentials
```

See [docs/architecture.md](docs/architecture.md)'s "Azure deployment roadmap" for why `infra/` is being built in phases and what's deliberately still missing (Key Vault, Service Bus, Web PubSub, OpenAI, Speech, the `pipeline` service). The GitHub Actions workflows in `.github/workflows/` currently only checkout code — the actual `azure/login` / `azd deploy` steps are commented out until `azd pipeline config` has been run once.
