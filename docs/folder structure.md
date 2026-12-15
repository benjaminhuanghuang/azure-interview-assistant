# Folder Structure

```txt
azure-interview-assistant/
├── azure.yaml                          # azd project file: web / api services (pipeline not wired up yet)
├── .gitignore
│
├── infra/                              # Bicep, provisioned by `azd up`
│   ├── main.bicep                      # Entry point, wires up the modules below
│   ├── main.parameters.json            # Maps AZURE_ENV_NAME/AZURE_LOCATION into main.bicep's params
│   └── modules/
│       ├── monitor.bicep               # Log Analytics + Application Insights
│       ├── container-apps.bicep        # ACA environment; calls container-app.bicep per service (images are public on ghcr.io, no registry resource needed)
│       ├── container-app.bicep         # Generic, reusable single-Container-App module
│       ├── cosmos.bicep                # Cosmos DB for NoSQL (separate `cosmosLocation`: free-tier capacity wasn't available in the main region, see the file's comment)
│       ├── storage.bicep               # Blob Storage (recordings)
│       ├── servicebus.bicep            # TODO: queue for the async pipeline
│       ├── webpubsub.bicep             # TODO: real-time progress push to the frontend
│       ├── openai.bicep                # TODO: Azure OpenAI in Foundry Models
│       ├── speech.bicep                # TODO: Azure Speech (STT/TTS)
│       └── keyvault.bicep              # TODO: secrets, used with Managed Identity
│
├── apps/
│   ├── web/                            # Next.js 16 (App Router) frontend — Azure Container Apps
│   │   ├── auth.ts                     # Auth.js config: Google + GitHub providers, roles via ADMIN_EMAILS (see docs/auth.md)
│   │   ├── proxy.ts                    # Route protection: no session -> /login, /admin/** -> needs "admin" role
│   │   ├── app/
│   │   │   ├── layout.tsx              # Root layout, fonts, <Toaster />
│   │   │   ├── page.tsx                # Landing page
│   │   │   ├── globals.css             # Tailwind v4 + shadcn/ui theme tokens
│   │   │   ├── api/auth/[...nextauth]/ # Auth.js route handler
│   │   │   ├── (auth)/login/           # Sign-in page (Google/GitHub buttons)
│   │   │   ├── (user)/                 # Route group sharing app/(user)/layout.tsx's nav; URLs unaffected
│   │   │   │   ├── dashboard/          # Analytics dashboard (trend charts)
│   │   │   │   ├── interview/          # Voice interview: TTS, waveform, interruption
│   │   │   │   └── playback/[id]/      # Per-question playback: audio + transcript + AI notes
│   │   │   ├── admin/                  # Question bank, LLM cost, dead-letter re-run (own layout, admin-only via proxy.ts)
│   │   │   └── report/[token]/         # Public, read-only, expiring shared report (no nav/auth)
│   │   ├── components/
│   │   │   ├── ui/                     # shadcn/ui components (Radix base, Nova preset)
│   │   │   ├── user-menu.tsx           # Session-reading avatar/sign-out menu (own Suspense boundary)
│   │   │   └── score-trend-chart.tsx   # recharts client component (can't live in a server component, see its comment)
│   │   ├── lib/
│   │   │   ├── utils.ts                # shadcn/ui `cn()` helper
│   │   │   ├── api-token.ts            # Mints the signed JWT sent to the api (see docs/auth.md)
│   │   │   ├── api-client.ts           # Calls the FastAPI backend
│   │   │   └── webpubsub-client.ts     # Subscribes to scoring-progress events
│   │   ├── types/next-auth.d.ts        # Session/JWT type augmentation for the `roles` claim
│   │   ├── .env.example                # Required env vars for Auth.js + api-token signing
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
│       │   │   ├── auth.py             # Verifies the JWT web mints (shared secret), RBAC (user/admin)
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
│   └── pipeline/                       # Async scoring pipeline — ACA Job, triggered by Service Bus (not deployable yet, see azure.yaml)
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
│       ├── deploy-web.yml              # Build -> push to ghcr.io -> OIDC login -> az containerapp update
│       ├── deploy-api.yml              # Same shape as deploy-web.yml
│       └── deploy-worker.yml           # Still a checkout-only stub (pipeline isn't deployable yet)
│
├── docs/
│   ├── architecture.md                 # Azure deployment roadmap (phases)
│   ├── auth.md                         # Auth design: Auth.js, Google/GitHub, the shared-secret JWT between web/api
│   ├── azure-resources.md              # Every real Azure resource actually provisioned, for review/cleanup
│   ├── deployment.md                   # GitHub Actions OIDC setup, repo variables, verifying a deploy
│   └── folder structure.md             # This file
│
└── README.md
```

## Notes

- `apps/web` and `apps/api` each have their own `Dockerfile` and map to one
  `azd`/GitHub Actions service; they deploy and scale independently.
  `workers/pipeline` has a `Dockerfile` too but isn't wired into
  `azure.yaml` or a working GitHub Actions workflow yet — see
  `docs/architecture.md`'s roadmap.
- `apps/api` is a long-running request/response service (scale-to-zero ACA
  app). `workers/pipeline` is event-driven (ACA Job triggered by a Service Bus
  message): it runs once per message and exits, rather than staying up.
- `packages/shared_py` holds the Cosmos schema and scoring rubric so
  `apps/api` and `workers/pipeline` can't drift apart on the data shape or
  prompts.
- `infra/modules/*.bicep` is one file per Azure resource so each can be
  changed independently; `infra/main.bicep` wires them together for `azd up`.
  There's no `infra/` module for identity: the Entra External ID tenant this
  project originally planned to provision via Bicep (`ciamDirectories`)
  turned out to be blocked by this subscription's region policy — see
  `docs/auth.md`'s "Why not Entra External ID" section. Auth is Google/GitHub
  OAuth instead, which needs no Azure-side resource at all.
- `apps/web` uses shadcn/ui (Radix base, Nova preset, Tailwind v4): `button`,
  `card`, `dialog`, `alert-dialog`, `input`, `label`, `tabs`, `table`, `badge`,
  `dropdown-menu`, `select`, `separator`, `skeleton`, `progress`, `sonner`,
  `alert`, `textarea`, `avatar`, `chart` under `components/ui/`. Add more with
  `npx shadcn@latest add <component>`.
