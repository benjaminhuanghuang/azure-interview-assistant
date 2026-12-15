# Interview Assistant running on Azure

## Features

- Generate interview questions based on the job description, company background, specific technologies, and specific role
- Real-time voice interview: AI asks questions by voice, shows a waveform while the user answers, and the user can interrupt the interviewer mid-sentence
- Async scoring with real-time progress on the frontend (Web PubSub)
- Analytics dashboard: trend charts across dimensions like communication, technical depth, structure.
- Playback: audio and transcript highlighted in sync, with AI commentary alongside
- Practice a given topic multiple times, record each attempt's score, and compare where you improved or regressed
- Admin page and observability: manage the question bank, view LLM costs and failed jobs, able to re-run jobs from the dead-letter queue

## Tech Stack

### Frontend

- Next.js (App Router) + shadcn/ui + TailwindCSS
- Auth.js

### Backend API

- Python FastAPI

### Container Platform

- GitHub Container Registry (ghcr.io): stores the built `web`/`api` images, public so Container Apps can pull them with no registry credentials at all. Free — avoids Azure Container Registry's flat ~$5/month (no free tier). Images get built and pushed by GitHub Actions using its built-in `GITHUB_TOKEN`, no manually-managed token anywhere.
- Azure Container Apps (ACA) Environment: shared hosting environment both services run in. Each service has its own managed identity (used for Cosmos/Storage RBAC, not for pulling images) and scales independently (scale-to-zero when idle).

### Auth

- Auth.js (next-auth v5) on the frontend: Google + GitHub OAuth sign-in
- `web` mints a short-lived, shared-secret-signed JWT for calling `api` (not a provider token — Google/GitHub don't issue one usable for that); `api` validates it and enforces `user`/`admin` roles. See [docs/auth.md](docs/auth.md) for the design and why it isn't Entra External ID.

### Data

- Azure Cosmos DB for NoSQL stores users, sessions, and per-question record
- Azure Blob Storage for frontend upload

### AI

- Azure OpenAI in Foundry Models: generates questions from the JD, asks follow-ups, and scores against a rubric (outputting structured JSON)
- Azure Speech: STT (Speech-to-Text) and TTS (Text-to-Speech). Free tier is 500,000 neural characters per month, permanently free
azure.microsoft.com
- Azure AI Search (optional): turns the question bank and your own STAR stories into RAG,

### Async pipeline

- After a recording is uploaded, Blob triggers Event Grid, the event goes into a Service Bus queue, then ACA Jobs or Azure Functions execute: transcribe -> score -> write back to DB
- Azure Web PubSub pushes processing progress to the frontend in real time
- Needs to handle idempotency, retry, and the dead-letter queue properly

## Log Analytics + Application Insights

### Infra & DevOps

- Bicep + azd (Azure Developer CLI)
- GitHub Actions deploys via OIDC (OpenID Connect) federated credentials
- Managed Identity + Key Vault — no connection strings appear in code
- Application Insights + OpenTelemetry: a single trace can be followed from a frontend click all the way to the LLM call; also tracks token usage and cost per interview

## Budget control

- Azure Cosmos DB: 1000 RU/s and 5 GB storage per month
- Speech: 0.5M neural characters
- Web PubSub: 20,000 messages/ day, 20 concurrent connections/ unit
- Log Analytics： 5GB/month

## Access

[Web]<https://ca-web-j2lyjh7gxdb6i.happypond-58f3a062.canadacentral.azurecontainerapps.io/>

[Api]<https://ca-api-j2lyjh7gxdb6i.happypond-58f3a062.canadacentral.azurecontainerapps.io/>
