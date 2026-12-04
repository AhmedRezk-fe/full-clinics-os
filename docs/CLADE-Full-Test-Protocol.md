# CLADE — بروتوكول التيست الكامل — لكل Feature (مقفول، أحمد 4 ديسمبر)

> **القاعدة: مفيش Feature تتقفل من غير تيست كامل — Frontend + Backend + AI — والـ AI مربوط صح مع الاتنين.**

## 1. الـ AI مربوط إزاي؟ (العقد المقفول)
- **الـ Frontend ما يكلمش الـ AI مباشرة أبداً** — مفيش Token ولا URL بتاع الـ AI في الـ Frontend
- **الـ Frontend → الـ Backend (NestJS)** — عن طريق `POST /api/v1/ai/chat` — بالـ JWT بتاع المستخدم
- **الـ Backend → الـ AI Service (Python FastAPI)** — عن طريق Internal API + `X-AI-Service-Token` — وبيتأكد من الـ Token بمقارنة ثابتة (مش Presence بس) — والـ AI Service مش مكشوف للإنترنت
- **الـ AI → الـ Backend** — الـ AI بيرجع Intent منظم (مثلاً: حجز — دكتور/خدمة/تاريخ/وقت/Confidence) — والـ Backend هو اللي ينفذ الحجز — مش الـ AI
- **أي رد من الـ AI لازم يعدي على الـ Backend الأول** — للـ Tenant Check + الـ Permissions + الـ Audit Log

## 2. التيست الكامل — لكل Feature — 3 طبقات

### أ) Backend (NestJS + Prisma)
- `tsc --noEmit` نضيف
- Unit Tests: المنطق (منع التعارض، حساب الـ VAT، الـ State Machine، الـ Audience بيستثني الـ Opt-outs)
- Integration Tests: على PostgreSQL حقيقية — عزل الـ Tenant (A ما يشوفش B) — عزل الـ Branch (فلوس فرع A ما تظهرش في B)
- API Tests: كل Endpoint — مع Token صحيح (200) — من غير Token (401) — مع Token بتاع Tenant تاني (403) — مع داتا غلط (422)
- الـ Migration: `prisma generate && prisma migrate dev` على داتابيز جديدة فاضية — لازم يعدي من غير خطأ

### ب) Frontend (Next.js)
- `tsc --noEmit` نضيف
- كل صفحة جديدة: بتفتح، بتعرض الداتا من الـ Backend، والأكشنز (قبول/رفض/إلغاء/دفع) بتشتغل فعلاً — مش UI بس
- الفورم: Zod Validation — والقيم اللي طالعة من الـ Inputs (زي `datetime-local`) لازم تتطابق مع الـ Schema — وتتجرب فعلياً بالإرسال
- i18n — **من الأول، مش بعدين (أحمد، 4 ديسمبر): كل الـ Frontend Multi-Language من أول يوم** — الموقع التعريفي + الـ Dashboard + موقع العيادة + الـ PWA — كل صفحة، كل String — من أول PR. كل Key موجود في كل اللغات — ومفيش String متثبت في الكود — ومفيش Enum خام ظاهر للمستخدم — وصفحة بلغة واحدة بس = صفحة ناقصة
- Dark/Light — **من الأول برضه (أحمد، 4 ديسمبر): Dark Theme و Light Theme لكل الـ Frontend** — الموقع التعريفي + الـ Dashboard + موقع العيادة + الـ PWA — كل صفحة، كل Component — من أول PR. كل Theme ليه Dark + Light — ومفيش ألوان متثبتة (Tokens بس) — وصفحة بتشتغل في Theme واحد بس = صفحة ناقصة — والتيست الكامل بيفحص الاتنين في كل صفحة

### ج) AI (Python FastAPI + الربط)
- `/health` شغال
- من غير `X-AI-Service-Token` → 401 — و بـ Token غلط → 401 — و بـ Token صح → يرد
- الـ Chat بالعربي (سعودي/مصري) والإنجليزي — والـ Intent بيرجع منظم + Confidence
- **تيست الربط الكامل (أهم واحد):** رسالة من الـ Frontend → الـ Backend → الـ AI → Intent → الـ Backend ينفذ (مثلاً: حجز) → الرد يرجع للمستخدم — والـ Tenant بتاع المستخدم هو اللي يتسجل عليه — مش Tenant تاني
- الـ AI يجاوب من الـ Knowledge Base بس — وممنوع التشخيص النهائي — ودرجة الحرارة واطية (0.0-0.2)

## 3. جدول التيست — لكل Feature
| Feature | Backend | Frontend | AI + الربط | النتيجة |
|---|---|---|---|---|
| Auth (JWT) | ✅/❌ | ✅/❌ | — | |
| Booking | ✅/❌ | ✅/❌ | Intent حجز ✅/❌ | |
| Inbox | ✅/❌ | ✅/❌ | رد AI ✅/❌ | |
| Billing | ✅/❌ | ✅/❌ | — | |
| Campaigns | ✅/❌ | ✅/❌ | — | |
| Reminders | ✅/❌ | — | — | |
| Clinic Website | — | ✅/❌ | — | |
| PWA | — | ✅/❌ | — | |

## 4. قواعد التيست
- **التيست لازم يتنفذ فعلاً** — مش Audit قراءة كود بس — وأي حاجة ما اتنفذتش تتكتب "لم تُنفذ — ليه" بصراحة
- **أحمد وافق صراحة (4 ديسمبر) على تنفيذ التيست على كود الـ Repo المنسوخ** — يعني تشغيل `npm install / tsc / jest / uvicorn / next build` على نسخة الـ Clone مسموح
- **الـ Migration لازم تتجرب على داتابيز جديدة** — ولو مفيش PostgreSQL في البيئة — يتكتب كده — وما يتقالش "اتجربت" وهي ما اتجربتش
- **مفيش PR يتقفل من غير التيست الكامل بتاع الـ Feature بتاعه** — ولو حاجة فشلت — ما يتحطش Approve — يتصلح الأول أو يتبلغ
- تقرير التيست بيتكتب في `CLADE-Full-Test-Report-<Slice>.md` — بالعربي — جدول Pass/Fail — والأوامر والنتائج بالظبط
