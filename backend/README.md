# Backend — CLADE Clinics OS

Python FastAPI + SQLModel + Alembic + Pydantic v2 + PostgreSQL + Redis + ARQ.

Rules (locked):
- Backend-first: all logic, validation, permissions, pricing in Backend. Frontend displays only.
- Multi-tenant: `tenant_id` on every table, resolved from JWT server-side only.
- Branch isolation: `branch_id` on every booking/patient/invoice. Money per branch is NEVER mixed.
- Auth: Google + Apple + Email/Password. Signup Step 1 = email only (Email/Password only — Google/Apple skip Step 1). Step 2 = complete data. Access token 15 min in memory, Refresh token in HTTP-only cookie.
- Layers: API → Service → Domain → Repository → Infra. No API-to-DB direct access.

Scaffold to be added in Slice 1 (feature branch + PR).
