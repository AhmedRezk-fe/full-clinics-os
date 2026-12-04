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

## Workflow — Pull Requests only
- `main` is protected — never push directly to it.
- Every feature: new branch `feature/<name>` → PR → full check (feature complete, endpoints + API working, tests passing, tenant/branch isolation verified) → squash merge.
- See `docs/CLADE-GitHub-PR-Workflow.md`.

## Docs
- Full plan: `docs/CLADE-Full-Plan-2026.md`
- Auth: `docs/CLADE-Auth-Spec.md`
- Frontend stack / state / security / testing: `docs/CLADE-Frontend-Stack-State-Security-Testing.md`
- Backend decision (NestJS vs FastAPI): `docs/CLADE-Backend-Decision-NestJS-vs-FastAPI.md`
