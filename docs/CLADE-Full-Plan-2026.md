# CLADE Clinics OS — الخطة الكاملة
## كل حاجة أحمد قالها + كل حاجة خدتها من Wittify — خطوة بخطوة
## 4 ديسمبر 2026 — (Wittify هو المرجع، مش notify.ai — notify معروض للبيع)

## 0. المنتج في سطر واحد
**نظام عيادات سعودي كامل:** استقبال ذكي (شات + صوت) بيرد على واتساب وإنستجرام وموقع العيادة 24/7 ويحجز، وداشبورد واحد للحجوزات والمرضى والفواتير والحملات والتقارير — وكل فرع فلوسه لوحده.

**Hero بتاعنا:** "مفيش مريض يضيع من عيادتك تاني"

## 1. التقسيم — Frontend / Backend / AI
- **Frontend:** Marketing `clade.sa` + Dashboard `app.clade.sa` + Clinic Website (كل عيادة) + Patient PWA
- **Backend:** FastAPI + PostgreSQL + Redis + ARQ — كل حاجة في الـ Backend، Layers مفصولة، Multi-Tenant، عزل Tenant + Branch، فلوس كل فرع لوحدها
- **AI:** AI Receptionist (Text / Voice / Hybrid) + Copilot (ملخصات + Transcript) + Growth (حملات + توقع No-show)

## 2. الـ Modules — من Wittify + من العيادات
| # | Module | منين؟ | V |
|---|---|---|---|
| 1 | AI Receptionist — Text / Voice / Hybrid | Wittify AI Agents | V1 |
| 2 | Inbox — واتساب / إنستجرام / ماسنجر / تليجرام / موقع | Wittify Fusion CX | V1 |
| 3 | Booking — كالندر + دكتور + خدمة + فرع + Waitlist | عيادات | V1 |
| 4 | Patients + EMR — ملف واحد، حساسية، باقات جلسات | عيادات | V1 |
| 5 | Doctors — مواعيد + تراخيص + عمولة | عيادات | V1 |
| 6 | Billing — فواتير + Moyasar/Tap + mada/Apple Pay/STC Pay + كاش + ZATCA | عيادات | V1 |
| 7 | Campaigns — 12 حملة جاهزة + Segmentation + A/B + Click-to-WhatsApp | Wittify + عيادات | V1 |
| 8 | Cases — شكاوى / اقتراحات كـ Tasks | عيادات | V1 |
| 9 | Knowledge Base — PDF/Word/Excel + صور + صوت + موقع (Crawl) + FAQ | Wittify KB | V1 |
| 10 | Voice Library — أصوات سعودي/مصري/إماراتي + Custom في Pro | Wittify Faseeh | V1 Growth+ |
| 11 | STT — تحويل صوت لنص (Faheem style) | Wittify Faheem | V1 |
| 12 | Visitor Tracking — Live + UTM + Funnel + إيراد حسب المصدر | عيادات + Plausible style | V1 |
| 13 | Clinic Website — كل الصفحات + Page Builder من الداشبورد | عيادات | V1 |
| 14 | Integrations Tab — واتساب، Moyasar/Tap، Google Calendar/Maps، SMS، Email | Wittify Integrations | V1 |
| 15 | Finance Add-on — دخل / مصروف / عمولة دكتور — +20-30 ر.س/شهر | عيادات | Add-on |
| 16 | Multi-Language — سعودي نجدي/حجازي + مصري + إماراتي + إنجليزي | Wittify 25+ dialect | V1 |
| 17 | Geo + Currency — Cloudflare CF-IPCountry → عملة + لغة + بوابة دفع حسب الدولة | عيادات | V1 |
| 18 | .SA Domain — .sa / .com.sa / .med.sa — تسجيل + ربط | عيادات | V1 |
| 19 | QA — تقييم محادثات ومكالمات الاستقبال | Wittify QA | V2 |
| 20 | nphies + Seha + API/Webhooks + HubSpot/Salesforce | عيادات + Wittify | V2 Pro |

## 3. القواعد المقفولة
- **Backend-First:** كل منطق/صلاحية/سعر في الـ Backend — Frontend يعرض بس
- **عزل:** `tenant_id` في كل جدول من JWT — `branch_id` في كل حجز/فاتورة — فلوس كل فرع لوحدها، دايماً
- **الاستثناء:** شات / حملات عبر الفروع بإذن صريح + Audit Log فقط
- **اللغة:** السعودية Default عربي — والتغيير حر في أي وقت — `t()` بس، ممنوع `if lang`
- **العملة:** كل عملة لها سعرها — مش نفس الرقم والعملة بتتغير — Selector يغلب الـ IP
- **الصوت:** Text في كل الباقات — Voice في Growth+ — Hybrid الكامل في Pro+
- **Legal-Safe:** فكرة وهيكل من Wittify — صياغة وتنفيذ من عندنا 100% — ممنوع نص حرفي / أرقامهم / أسمائهم
- **الاسم:** لسه مختارناش — CLADE مؤقت — المرشح الأول: نبض Nabd
- **السعودية أولاً:** SAR + 15% VAT — Moyasar/Tap — mada/Apple Pay/STC Pay — PDPL — داتا في السعودية

## 4. نبدأ إزاي — خطوة بخطوة

### المرحلة 0 — التثبيت (أسبوع 1)
1. ثبت الاسم (نبض؟ CLADE؟ طبيبي؟) — تحقق Domain + Trademark
2. ثبت الأسعار بالريال (Starter/Growth/Pro/Custom) — من جدول Wittify + المنافسين
3. ثبت Moyasar ولا Tap — افتح حساب تاجر
4. ثبت الـ Hero: "مفيش مريض يضيع من عيادتك تاني"

### المرحلة 1 — Slice 1: الحجز + الإنبوكس (أسبوع 2-5)
- Backend: Tenants + Branches + Auth + Booking + Inbox (واتساب أولاً)
- Frontend: Dashboard (Overview + Inbox + Bookings) + Clinic Website (Home + Booking)
- AI: Text Agent — يحجز ويرد على الأسئلة الشائعة
- QA: Tenant Isolation Tests + E2E حجز كامل

### المرحلة 2 — Slice 2: الفوترة + الحملات (أسبوع 6-9)
- Billing + Moyasar/Tap + ZATCA-ready + Cases
- Campaigns (12 حملة) + Source Analytics + Visitor Tracking
- AI: Voice (Growth) — Hybrid في Pro

### المرحلة 3 — Slice 3: الموقع + PWA + Finance (أسبوع 10-13)
- Clinic Website كامل + Page Builder + .SA Domain + PWA
- Knowledge Base (ملفات + صوت + موقع) + Voice Library
- Finance Add-on + Multi-Language + Geo/Currency

### المرحلة 4 — الإطلاق (أسبوع 14)
- 5 عيادات Beta من قايمة الـ 25 — مجاناً 14 يوم — Onboarding في 48 ساعة
- Demo بالداتا الحقيقية — فيديو 2 دقيقة — صفحة أسعار
- بعدها: مبيعات من القايمة كاملة

## 5. قايمة العيادات — 25 عيادة نكلمهم (الرياض + جدة)
التفاصيل الكاملة + الأرقام في: `CLADE-Prospects-25-Clinics.md`
- **الرياض — أسنان:** Kadoon، Aaji، Sigal، Dentakay، Ram، المهيدب، الفارابي، نوفا
- **الرياض — جلدية/تجميل:** Royal Clinic، Eve Clinic، Aesthetic Clinic Riyadh، Enfield Royal، Reveal، Dora
- **جدة — أسنان:** Ram Clinics، AQUA Dent، TAM Dental، بسمتي، أسنان بطل، Tabashir، Transparency، My Clinic، Green Dent، Bently
- **جدة — عام:** Experts Care، Mira Medical Center، الشاكرين

## 6. رسالة الواتساب — بالسعودي (جاهزة تبعتها)
في ملف `CLADE-Outreach-Message-SA.md` — نسختين: قصيرة (واتساب أول رسالة) + طويلة (بعد ما يرد)
