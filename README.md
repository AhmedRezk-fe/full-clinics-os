# CLADE Clinics OS — full-clinics-os

نظام عيادات سعودي كامل — استقبال ذكي (شات + صوت) بيرد على واتساب وإنستجرام وموقع العيادة 24/7 ويحجز، وداشبورد واحد للحجوزات والمرضى والفواتير والحملات والتقارير — وكل فرع فلوسه لوحده.

**Hero:** "مفيش مريض يضيع من عيادتك تاني"

## Stack (locked)
- **Frontend:** Next.js 15 + TypeScript strict + Tailwind CSS + shadcn/ui — TanStack Query (server state) + Zustand (client state) + React Hook Form + Zod
- **Backend:** **NestJS (TypeScript, Node.js)** + PostgreSQL + Prisma + Redis + BullMQ + WebSocket
- **AI:** **Python FastAPI service (separate, internal API only)** — OpenAI GPT-4o/5 + RAG + Whisper + TTS

## Structure
- `frontend/` — Dashboard (`app.clade.sa`) + Marketing site (`clade.sa`) + Clinic website + Patient PWA
- `backend/` — NestJS API — multi-tenant, branch-isolated, backend-first
- `ai-service/` — Python FastAPI — called by the backend only, never by the frontend
- `docs/` — Full plan, Auth spec, Frontend stack, Backend decision, GitHub PR workflow

## Run with Docker (recommended)
Prerequisites: Docker + Docker Compose v2.

```bash
cp .env.example .env        # fill in real secrets — never commit .env
docker compose up --build   # one command brings up the whole stack
```

| Service | URL |
|---|---|
| Frontend (Next.js) | http://localhost:3000 |
| Backend (NestJS API) | http://localhost:3001 |
| AI service (FastAPI, internal only) | http://localhost:8001/health |
| Postgres 16 | localhost:5432 |
| Redis 7 | localhost:6379 |

The backend container applies pending Prisma migrations on startup
(`prisma migrate deploy`) before starting the API. To run a migration
manually inside the running backend container:

```bash
docker compose exec backend npx prisma migrate dev --name <name>
docker compose exec backend npx prisma db seed
```

Run the test suite inside Docker:

```bash
docker compose -f docker-compose.yml -f docker-compose.test.yml --profile test up --build --abort-on-container-exit
```

Stop everything (data stays in the `pgdata` / `redisdata` volumes):

```bash
docker compose down
```

## Run without Docker
- Backend: `cd backend && cp .env.example .env && npm install && npx prisma generate && npx prisma migrate dev && npm run start:dev`
- Frontend: `cd frontend && npm install && npm run dev`
- AI: `cd ai-service && pip install -r requirements.txt && uvicorn main:app --port 8001`

## CI — GitHub Actions (`.github/workflows/ci.yml`)
Runs on every PR to `main` and on push to `main`. Jobs: backend
(`tsc` + `prisma validate` + Jest, against Postgres 16 + Redis 7
services), frontend (`tsc` + `next build`), ai-service (compile +
`/health` smoke test + 401 without token), docker (`docker compose
config` + `docker compose build`). A PR fails if any job fails.
**CI only — there is no deploy step** (no deploy target exists yet).

## Workflow — Pull Requests only
- `main` is protected — never push directly to it.
- Every feature: new branch `feature/<name>` → PR → full check (feature complete, endpoints + API working, tests passing, tenant/branch isolation verified) → squash merge.
- See `docs/CLADE-GitHub-PR-Workflow.md`.

## Architecture + Full-Test Protocol (locked rules)
- **Feature-based architecture:** `docs/CLADE-Feature-Based-Architecture.md` — every feature in its own folder (frontend `features/<feature>/`, backend `src/features/<feature>/`, AI `app/features/<capability>/`); UI alone, logic alone, no cross-feature imports except via `index.ts`.
- **Full-test protocol:** `docs/CLADE-Full-Test-Protocol.md` — every feature gets a full test (Frontend + Backend + AI) before its PR closes; tests must execute for real, anything not run is marked "not executed — why".

## Docs
- Full plan: `docs/CLADE-Full-Plan-2026.md`
- Auth: `docs/CLADE-Auth-Spec.md`
- Frontend stack / state / security / testing: `docs/CLADE-Frontend-Stack-State-Security-Testing.md`
- Backend decision (NestJS vs FastAPI): `docs/CLADE-Backend-Decision-NestJS-vs-FastAPI.md`
