# CLADE — GitHub Workflow: PRs + Main Protected + Check قبل الـ Merge
## قاعدة أحمد: ما نعملش Accept للـ PR غير لما كل حاجة تتفحص

## 1. الـ Repo
- **الاسم المقترح:** `clade-clinics-os`
- **الـ Structure:** Monorepo بسيط — `frontend/` (Next.js) + `backend/` (FastAPI) + `docs/`
- **الـ Main Branch:** `main` — محمي (Protected) — ممنوع Push مباشر عليه أبداً

## 2. الـ Workflow — دايماً بالـ Pull Request
1. **Branch جديد لكل Feature:** `feature/inbox-whatsapp` / `feature/booking-calendar` / `fix/auth-refresh`
2. **اشتغل على الـ Branch** — Commit صغير وواضح — رسالة Commit بالعربي أو الإنجليزي بس واضحة
3. **افتح Pull Request** — من الـ Branch لـ `main` — مع وصف: إيه اللي اتعمل، وإيه اللي اتفحص، ولينك الـ Task
4. **الـ Checks لازم تعدي:** `pnpm lint / typecheck / test / build` + `poetry run ruff / mypy / pytest` + CI
5. **الـ Review:** فحص كامل قبل الـ Merge — انظر قسم 3
6. **Merge:** Squash Merge — وحذف الـ Branch بعدها
7. **ممنوع:** Merge من غير PR — ممنوع Push على `main` مباشرة — ممنوع Force Push

## 3. قبل الـ Accept — Checklist (لازم كلها ✅)
- [ ] الـ Feature كاملة — مش ناقصة — وبتشتغل End-to-End
- [ ] كل الـ Endpoints شغالة — والـ API كامل — جربتها بـ curl / Postman — مش بس الكود مكتوب
- [ ] الـ Frontend شغال — الصفحة بتفتح — والـ Form بيبعت — والـ Error بيظهر صح
- [ ] الـ Tests عدت — Unit + Integration + E2E للـ Feature دي
- [ ] Tenant Isolation: Tenant A ما يشوفش Tenant B — والـ Branch Isolation: فرع ما يشوفش فرع تاني
- [ ] الـ Validation: Zod (Frontend) + Pydantic (Backend) — متطابقين
- [ ] مفيش Secret في الكود — مفيش Hardcoded Colors/Strings
- [ ] الـ PR أقل من 400 سطر — و One PR per Task

## 4. الـ Branches
- `main` — Production — محمي
- `develop` — (اختياري) — تجميع الـ Features قبل الـ Release
- `feature/*` — كل Feature Branch لوحدها
- `fix/*` — إصلاحات
- `hotfix/*` — إصلاح عاجل في Production

## 5. حالة الاتصال (4 ديسمبر)
- **GitHub مش متصل لسه في البيئة دي** — `status: not_connected` — لازم أحمد يكمل الـ Connect من اللينك — وبعدها أختار الـ Repositories — وبعدها أقدر أعمل الـ Repo وأبدأ الـ PRs.
