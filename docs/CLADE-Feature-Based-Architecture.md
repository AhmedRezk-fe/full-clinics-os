# CLADE — Feature-Based Architecture — القاعدة المقفولة (أحمد، 4 ديسمبر)

> **كل Feature لوحدها — منفصلة — والـ Logic لوحده — والـ UI لوحده — والكود مترتب — في الـ Frontend والـ Backend والـ AI.**

## 1. القاعدة — في سطر
**مفيش ملف مشترك عملاق — ومفيش Logic جوه الـ UI — ومفيش UI جوه الـ Logic — كل Feature في فولدر لوحده، بكل حاجة بتاعته، ولو شلت الفولدر، الـ Feature دي بس اللي بتتشال.**

## 2. الـ Frontend — Next.js (App Router)

```
frontend/
  app/
    [locale]/
      dashboard/
        bookings/page.tsx        ← صفحة بس — بتجمع الـ Components — مفيش Logic هنا
        inbox/page.tsx
      (clinic-site)/              ← موقع العيادة (Public)
  features/                        ← ★ قلب الـ Architecture — كل Feature فولدر لوحده
    booking/
      components/                  ← UI بس: BookingCalendar.tsx, AppointmentCard.tsx, BookingForm.tsx
      hooks/                       ← Logic بتاع الـ UI: useBookings.ts, useAvailability.ts
      api/                         ← الكلام مع الـ Backend: booking.api.ts (TanStack Query)
      schemas/                     ← Validation: booking.schema.ts (Zod)
      types/                       ← Types بتاعة الـ Feature بس: booking.types.ts
      i18n/                        ← مفاتيح الترجمة بتاعة الـ Feature: booking.en.json / booking.ar-SA.json
      __tests__/                   ← تيست الـ Feature: booking.test.ts
      index.ts                     ← اللي بيتصدّر برّه الـ Feature — والباقي Private
    inbox/
      components/  hooks/  api/  schemas/  types/  i18n/  __tests__/
    billing/
    campaigns/
    patients/
    doctors/
    auth/
    ...
  shared/                          ← ★ بس اللي بيتشارك فعلاً بين 3 Features أو أكتر
    components/                    ← Button, Card, Modal, Input — الـ Design System بس
    hooks/                         ← useToast, useDebounce
    lib/                           ← api-client (Axios/Fetch wrapper), query-client, i18n setup
    types/                         ← Types عامة بس
  lib/                             ← إعدادات عامة: theme, query, i18n
```

### قواعد الـ Frontend
- **الـ UI لوحده:** الـ Component بيعرض بس — بياخد Props وبيرجع JSX — مفيش `fetch` ومفيش `useQuery` جوه الـ Component — الـ Data بتيجي من الـ Hook
- **الـ Logic لوحده:** الـ Hook / الـ API Layer — هو اللي بيكلم الـ Backend — وبيعمل الـ Cache والـ Optimistic Update — والـ Component ما يعرفش الـ Backend أصلاً
- **الـ Validation لوحدها:** كل Zod Schema في `schemas/` بتاعة الـ Feature — والـ Backend بيعيد نفس الـ Validation بـ Pydantic/Zod — والاتنين لازم يتطابقوا
- **الـ Feature ما تستوردش من Feature تانية** — إلا عن طريق الـ `index.ts` بتاعها — ولو محتاجة حاجة مشتركة — تتحط في `shared/`
- **ملف الـ Component < 200 سطر** (قاعدة الـ DESIGN.md) — ولو كبر — يتقسم

## 3. الـ Backend — NestJS

```
backend/src/
  main.ts                          ← Bootstrap بس
  app.module.ts                    ← بيركّب الـ Modules — مفيش Logic هنا
  common/                          ← Guards, Interceptors, Decorators, Filters — المشترك بس
    guards/tenant.guard.ts         ← TenantGuard — JWT → tenant_id
    decorators/
    filters/
  features/                        ← ★ كل Feature = Module لوحده
    booking/
      booking.module.ts
      booking.controller.ts        ← الـ HTTP بس — بيستقبل الطلب ويرجعه — مفيش Business Logic هنا
      booking.service.ts           ← الـ Business Logic: منع التعارض، الـ State Machine، الـ Waitlist
      booking.repository.ts        ← الكلام مع الـ DB (Prisma) — الـ Queries هنا بس
      dto/                         ← CreateBookingDto, UpdateBookingDto (Validation)
      booking.types.ts
      booking.service.spec.ts      ← تيست الـ Feature
    inbox/
    billing/
    campaigns/
    auth/
    tenants/
    ...
  prisma/
    schema.prisma                  ← الـ Models — كل Model في سكشن بتاع الـ Feature بتاعته
```

### قواعد الـ Backend
- **الـ Controller لوحده:** HTTP بس — Validation بالـ DTO — وبعدين ينادي الـ Service — مفيش Logic هنا
- **الـ Service لوحده:** الـ Business Logic كله هنا — ومفيش Prisma مباشر في الـ Service — بيكلم الـ Repository
- **الـ Repository لوحده:** الـ Queries — وكل Query لازم فيها `tenant_id` + `branch_id` — ومفيش Query من غيرهم
- **الـ Module ما يكلمش Module تاني مباشر** — بيكلم عن طريق الـ Service بتاعه — ولو فيه Event (مثلاً: حجز اتعمل → تذكير) — بيبقى عن طريق الـ Queue (BullMQ) — مش Call مباشر
- **الـ AI Service ما يتكلمش مع الـ DB مباشرة** — بيكلم الـ Backend عن طريق الـ Internal API

## 4. الـ AI Service — Python FastAPI

```
ai-service/
  main.py                          ← Bootstrap + /health بس
  app/
    core/                          ← Config + Auth (Service Token) + Clients (LLM/STT/TTS)
    features/                      ← ★ كل قدرة AI = Feature لوحدها
      booking_intent/
        handler.py                 ← الـ Logic: الرسالة → Intent منظم
        prompts.py                 ← الـ Prompts بتاعة الـ Feature دي بس
        schemas.py
        test_booking_intent.py
      summarization/               ← ملخصات المحادثات
      transcription/               ← STT
      voice/                       ← TTS
    knowledge/                     ← RAG — الـ KB — الـ Retrieval لوحده
```

### قواعد الـ AI
- **كل Intent/قدرة في فولدر لوحده** — والـ Prompt بتاعها معاها — مش Prompts متناثرة في الكود
- **الـ LLM Provider ورا Interface** — عشان يتبدل (OpenAI ↔ Gemini ↔ Claude) من غير ما نغير الـ Features
- **مفيش قرار تنفيذي في الـ AI** — الـ AI بيرجع Intent — والـ Backend هو اللي ينفذ

## 5. الفحص — في كل PR
- [ ] الـ Feature الجديدة في فولدر لوحده — مش ملفات متناثرة
- [ ] مفيش Logic في الـ Components — ومفيش UI في الـ Services
- [ ] مفيش Import من جوه Feature تانية (إلا عن طريق `index.ts`)
- [ ] الـ Shared فيه بس اللي بيتشارك فعلاً — مش "يمكن نحتاجه بعدين"
- [ ] كل Feature ليها تيست لوحدها — ولو شلت الفولدر، الـ Feature دي بس اللي بتقف
