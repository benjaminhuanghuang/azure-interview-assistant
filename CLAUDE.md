# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Interview Assistant: an AI voice-interview practice app running on Azure. See [README.md](README.md) for the full feature list and tech stack, and [docs/folder structure.md](docs/folder%20structure.md) for the directory layout and rationale.

**Current state: scaffold only.** `apps/api/app/**`, `workers/pipeline/handlers/**`, and `infra/modules/*.bicep` are stub files (routers with no logic, empty service/handler bodies, bicep modules that are just a `// TODO` comment). Don't assume any endpoint, handler, or Azure resource is implemented until you've checked the file's actual contents.

All file content in this repo (code, comments, docs, commit messages) is written in English, regardless of what language the conversation is in.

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
uvicorn app.main:app --reload
pytest   # testpaths = ["tests"], currently empty
```

### Pipeline worker (`workers/pipeline`)

```sh
cd workers/pipeline
pip install -e .
python main.py
```

### Infra (`azd`)

```sh
azd up                 # provision + deploy all three services
azd deploy <service>   # web | api | pipeline — one service only
azd pipeline config     # wires up GitHub Actions OIDC federated credentials
```

The GitHub Actions workflows in `.github/workflows/` currently only checkout code — the actual `azure/login` / `azd deploy` steps are commented out until `azd pipeline config` has been run once.
