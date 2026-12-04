# CLADE Clinics OS — full-clinics-os

نظام عيادات سعودي كامل — استقبال ذكي (شات + صوت) بيرد على واتساب وإنستجرام وموقع العيادة 24/7 ويحجز، وداشبورد واحد للحجوزات والمرضى والفواتير والحملات والتقارير — وكل فرع فلوسه لوحده.

**Hero:** "مفيش مريض يضيع من عيادتك تاني"

## Stack
- **Frontend:** Next.js 15 + TypeScript strict + Tailwind CSS + shadcn/ui — TanStack Query (server state) + Zustand (client state) + React Hook Form + Zod
- **Backend:** Python FastAPI + SQLModel + Alembic + Pydantic v2 + PostgreSQL + Redis + ARQ
- **AI:** AI Receptionist (Text / Voice / Hybrid) — Saudi Najdi/Hejazi, Egyptian, Emirati + English

## Structure
- `frontend/` — Dashboard (`app.clade.sa`) + Marketing site (`clade.sa`) + Clinic website + Patient PWA
- `backend/` — FastAPI — multi-tenant, branch-isolated, backend-first
- `docs/` — Full plan, Auth spec, Frontend stack, GitHub PR workflow

## Workflow — Pull Requests only
- `main` is protected — never push directly to it.
- Every feature: new branch `feature/<name>` → PR → full check (feature complete, endpoints + API working, tests passing, tenant/branch isolation verified) → squash merge.
- See `docs/CLADE-GitHub-PR-Workflow.md`.

## Docs
- Full plan: `docs/CLADE-Full-Plan-2026.md`
- Auth: `docs/CLADE-Auth-Spec.md`
- Frontend stack / state / security / testing: `docs/CLADE-Frontend-Stack-State-Security-Testing.md`
