# CLADE — Frontend Stack + State Management + Validation + Security + Testing
## Frontend و Backend مع بعض — القرارات مقفولة

## 1. State Management — القرار النهائي (توصية، مش مقفول من أحمد)

### القاعدة: Server State ≠ Client State — كل واحد له أداة

| نوع الـ State | الأداة | ليه؟ |
|---|---|---|
| **Server State** — حجوزات، محادثات، مرضى، فواتير — جاية من الـ Backend | **TanStack Query (React Query)** | Cache + Refetch + Optimistic Update + Pagination + Retry — جاهزة، من غير ما نكتبها |
| **Client State** — Sidebar مفتوح/مقفل، المحادثة المختارة، الفلاتر، الـ Modal | **Zustand** | خفيف (3KB)، من غير Boilerplate، Store صغير لكل Feature — `useInboxStore()` |
| **Form State** — حقول الفورم، الأخطاء، الـ Submit | **React Hook Form + Zod** | انظر قسم 2 |

### ليه مش Redux Toolkit؟
- **Redux Toolkit:** قوي، بس Boilerplate كتير (Slices + Thunks + Selectors) — و CLADE مش محتاج Global Store ضخم — أغلب الـ State عندنا Server State (من الـ Backend) مش Client State
- **لو المشروع كبر جداً** (10+ Features معقدة بتشارك State) — نراجع القرار — بس دلوقتي: **Zustand + React Query أسرع وأخف وأسهل في الـ Testing**
- **ممنوع:** نستخدم الاتنين مع بعض لنفس الـ State — كل State له مكان واحد بس

### مثال — Inbox
```ts
// Server State — React Query
const { data: conversations } = useQuery(['conversations', tenantId], fetchConversations)
// Client State — Zustand
const { selectedId, setSelectedId } = useInboxStore()
// Form — React Hook Form + Zod
const form = useForm({ resolver: zodResolver(sendMessageSchema) })
```

## 2. Validation — Zod + React Hook Form (+ Pydantic في الـ Backend)

### Frontend
- **Zod** — كل Schema في ملف واحد لكل Feature: `booking.schema.ts` — `patient.schema.ts` — `invoice.schema.ts`
- **React Hook Form + `@hookform/resolvers/zod`** — الـ Form يتربط بالـ Schema — الخطأ يظهر تحت الحقل بالعربي
- **مثال:** رقم جوال سعودي: `z.string().regex(/^(\+966|0)5\d{8}$/, 'رقم الجوال السعودي لازم يبدأ بـ 05')`
- **ممنوع:** Validation في الـ `onChange` لوحده من غير Schema — الـ Schema هو مصدر الحقيقة

### Backend — نفس القواعد، مرتين
- **Pydantic v2** — كل Request/Response له Model — والـ Backend **يعيد** الـ Validation حتى لو الـ Frontend عملها — **ممنوع نثق في الـ Frontend**
- **Zod (Frontend) و Pydantic (Backend) لازم يتطابقوا** — نفس الحقول، نفس الشروط — والـ CI يفحص التعارض

## 3. Security — Frontend + Backend

### Backend (الأساسي)
- **Tenant Isolation:** `tenant_id` من JWT على السيرفر بس — كل Query تفلتر بيه — تست عزل لكل Feature
- **Branch Isolation:** `branch_id` في كل حجز/فاتورة — فلوس كل فرع لوحدها
- **Auth:** JWT + Refresh — OTP Hashed + Single-use + Rate-limited — Reset Token ما يعملش Login أوتوماتيك
- **Roles:** Owner / Admin / Manager / Receptionist / Doctor / Finance / Viewer — صلاحية `resource:action` — تتحقق على السيرفر قبل كل Mutation
- **PDPL:** تشفير في التخزين والنقل — Consents منفصلة — حقوق المريض (اطلاع / تصحيح / حذف) — الداتا في السعودية
- **Webhooks/Payments:** توقيع + Idempotency Key — مفيش دفعة تتسجل مرتين
- **No Secrets:** مفيش Secret في الكود أو الـ Logs

### Frontend
- **مفيش منطق حساس في الـ Frontend:** الأسعار، والصلاحيات، والـ Branch — كلها من الـ Backend — الـ Frontend يعرض بس
- **XSS:** React بيهرب النص أوتوماتيك — ممنوع `dangerouslySetInnerHTML` إلا بمراجعة
- **Tokens:** Access Token في Memory (مش LocalStorage) — Refresh Token في HttpOnly Cookie
- **File Upload:** نوع + حجم + Virus Scan على السيرفر — مش على الـ Frontend

## 4. Testing — Frontend + Backend — مراحل

| المرحلة | Frontend | Backend |
|---|---|---|
| **Unit** | Vitest + Testing Library — Components + Hooks + Zod Schemas | Pytest — Services + Repositories — على Postgres حقيقي مش Mock DB |
| **Integration** | MSW (Mock Service Worker) — الـ API كله Mock | API Tests — كل Endpoint — + Tenant Isolation (A ما يشوفش B) + Permission 403/422 |
| **E2E** | Playwright — حجز كامل من الشات للفاتورة — واتساب → رد → حجز — شكوى → إغلاق | E2E مع الـ Frontend — نفس السيناريوهات |
| **Performance** | LCP <2.5s على 4G — CLS <0.1 — INP <200ms | API p95 <500ms — Webhook Ack <1s |
| **Security** | XSS + Injection + File Upload | Cross-tenant + Webhook Replay + Rate Limit |

### Definition of Done — قبل ما Task يتقفل
- `pnpm lint / typecheck / test / build` — يعدي
- `poetry run ruff check / mypy / pytest` — يعدي
- مفيش حذف Tests عشان الـ CI يعدي
- One PR per Task — أقل من 400 سطر
