# Folder Structure

```txt
azure-interview-assistant/
├── azure.yaml                          # azd project file: defines the web / api / pipeline services
├── .gitignore
│
├── infra/                              # Bicep, provisioned by `azd up`
│   ├── main.bicep                      # Entry point, wires up the modules below
│   ├── main.parameters.json            # Maps AZURE_ENV_NAME/AZURE_LOCATION into main.bicep's params
│   └── modules/
│       ├── container-apps.bicep        # ACA environment; calls container-app.bicep per service (images are public on ghcr.io, no registry resource needed)
│       ├── container-app.bicep         # Generic, reusable single-Container-App module
│       ├── cosmos.bicep                # Cosmos DB for NoSQL
│       ├── storage.bicep               # Blob Storage (recordings)
│       ├── servicebus.bicep            # Queue for the async pipeline
│       ├── webpubsub.bicep             # Real-time progress push to the frontend
│       ├── openai.bicep                # Azure OpenAI in Foundry Models
│       ├── speech.bicep                # Azure Speech (STT/TTS)
│       ├── keyvault.bicep              # Secrets, used with Managed Identity
│       └── monitor.bicep               # Application Insights + OpenTelemetry
│
├── apps/
│   ├── web/                            # Next.js 16 (App Router) frontend — Azure Container Apps
│   │   ├── app/
│   │   │   ├── layout.tsx              # Root layout, fonts, <Toaster />
│   │   │   ├── page.tsx                # Landing page
│   │   │   ├── globals.css             # Tailwind v4 + shadcn/ui theme tokens
│   │   │   ├── (auth)/                 # Sign-in / sign-up (Entra External ID)
│   │   │   ├── interview/              # Voice interview: TTS, waveform, interruption
│   │   │   ├── playback/[id]/          # Per-question playback: audio + transcript + AI notes
│   │   │   ├── dashboard/              # Analytics dashboard (trend charts)
│   │   │   ├── admin/                  # Question bank, LLM cost, dead-letter re-run
│   │   │   └── report/[token]/         # Public, read-only, expiring shared report
│   │   ├── components/
│   │   │   └── ui/                     # shadcn/ui components (Radix base, Nova preset)
│   │   ├── lib/
│   │   │   ├── utils.ts                # shadcn/ui `cn()` helper
│   │   │   ├── api-client.ts           # Calls the FastAPI backend
│   │   │   └── webpubsub-client.ts     # Subscribes to scoring-progress events
│   │   ├── components.json             # shadcn/ui config
│   │   ├── next.config.ts
│   │   ├── tsconfig.json
│   │   ├── package.json
│   │   └── Dockerfile
│   │
│   └── api/                            # FastAPI backend — Azure Container Apps
│       ├── app/
│       │   ├── main.py
│       │   ├── core/
│       │   │   ├── config.py           # Settings from env vars / Key Vault
│       │   │   ├── auth.py             # JWT validation + RBAC (user/admin)
│       │   │   └── telemetry.py        # OpenTelemetry / App Insights
│       │   ├── routers/
│       │   │   ├── questions.py        # Generate interview questions from a JD
│       │   │   ├── interviews.py       # Sessions, answer submission, attempt history
│       │   │   ├── scoring.py          # Scoring status/results
│       │   │   ├── admin.py            # Question bank, LLM cost, dead-letter
│       │   │   └── reports.py          # Shareable report links
│       │   ├── services/
│       │   │   ├── llm_service.py      # Azure OpenAI: questions, follow-ups, rubric scoring
│       │   │   ├── speech_service.py   # Azure Speech: STT/TTS
│       │   │   └── rag_service.py      # Azure AI Search: question bank + STAR stories
│       │   ├── models/
│       │   │   └── entities.py         # Cosmos entities: User, Session, Attempt, Score
│       │   └── repositories/
│       │       ├── cosmos_repository.py
│       │       └── blob_repository.py  # Issues SAS URLs for direct client upload
│       ├── tests/
│       ├── pyproject.toml
│       └── Dockerfile
│
├── workers/
│   └── pipeline/                       # Async scoring pipeline — ACA Job, triggered by Service Bus
│       ├── handlers/
│       │   ├── transcribe.py           # Step 1: Blob -> Azure Speech STT -> transcript
│       │   ├── score.py                # Step 2: LLM scoring -> write to Cosmos -> Web PubSub
│       │   └── dead_letter.py          # Retry-exhausted messages; admin re-run entry point
│       ├── main.py                     # Job entry point
│       ├── pyproject.toml
│       └── Dockerfile
│
├── packages/
│   └── shared_py/                      # Shared between apps/api and workers/pipeline
│       ├── shared/
│       │   ├── schema.py               # Cosmos document shape, shared by both sides
│       │   └── rubric.py               # Scoring rubric + prompt templates
│       └── pyproject.toml
│
├── .github/
│   └── workflows/
│       ├── deploy-web.yml              # OIDC federated credential, no secrets in the repo
│       ├── deploy-api.yml
│       └── deploy-worker.yml
│
├── docs/
│   └── architecture.md
│
└── README.md
```

## Notes

- `apps/web`, `apps/api`, and `workers/pipeline` each have their own `Dockerfile`
  and map to one `azd` service in `azure.yaml`; they deploy and scale
  independently.
- `apps/api` is a long-running request/response service (scale-to-zero ACA
  app). `workers/pipeline` is event-driven (ACA Job triggered by a Service Bus
  message): it runs once per message and exits, rather than staying up.
- `packages/shared_py` holds the Cosmos schema and scoring rubric so
  `apps/api` and `workers/pipeline` can't drift apart on the data shape or
  prompts.
- `infra/modules/*.bicep` is one file per Azure resource so each can be
  changed independently; `infra/main.bicep` wires them together for `azd up`.
- `apps/web` uses shadcn/ui (Radix base, Nova preset, Tailwind v4): `button`,
  `card`, `dialog`, `alert-dialog`, `input`, `label`, `tabs`, `table`, `badge`,
  `dropdown-menu`, `select`, `separator`, `skeleton`, `progress`, `sonner`,
  `alert`, `textarea`, `avatar`, `chart` under `components/ui/`. Add more with
  `npx shadcn@latest add <component>`.
