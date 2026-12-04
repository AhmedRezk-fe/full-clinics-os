# Backend — CLADE Clinics OS

**NestJS (TypeScript, Node.js)** + PostgreSQL + Prisma + Redis + BullMQ + WebSocket.
AI lives in a separate Python FastAPI service (`../ai-service/`) — internal API only.

## Run
```bash
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npm run start:dev   # http://localhost:3001/api/v1
```

## Rules (locked)
- Backend-first: all logic, validation, permissions, pricing in Backend.
- Multi-tenant: `tenant_id` from the JWT server-side only — never trust the client.
- Branch isolation: `branch_id` on every booking/patient/invoice. Money per branch is NEVER mixed.
- Auth: Google + Apple + Email/Password. Signup Step 1 = email only (Email/Password only — Google/Apple skip Step 1). Step 2 = complete data. Access token 15 min in memory, Refresh token in HTTP-only cookie.
- Layers: Controller → Service → Prisma. No controller talks to the DB directly.