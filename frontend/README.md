# Frontend — CLADE Clinics OS

Next.js 15 App Router + TypeScript strict + Tailwind CSS + shadcn/ui.

- Server state: TanStack Query (`lib/query.tsx`)
- Client state: Zustand (`lib/store.ts`)
- Forms: React Hook Form + Zod (schemas must match Backend Zod models)
- i18n: `t('keyword')` only — no `if lang` — dictionaries per dialect: ar-SA (Najdi/Hejazi), ar-EG, ar-AE, ar, en. Saudi default is Arabic.
- Themes: every theme has Dark + Light variants (oklch) — CLADE Blue (default), Clinical Green, Teal, Purple, High Contrast, Brand Theme.

## Run
```bash
npm install
npm run dev   # http://localhost:3000
```
