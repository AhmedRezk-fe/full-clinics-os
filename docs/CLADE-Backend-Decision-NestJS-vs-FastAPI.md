# CLADE — Backend Decision: NestJS (Node) + Python AI — ولا FastAPI كله؟
## مقارنة بالسرعة والـ Security والـ Scalability — اقتراح، مش مقفول

## 1. الخيارين

|  | A: FastAPI كله (القديم) | B: NestJS للـ Backend + Python للـ AI (الجديد — اقتراح أحمد) |
|---|---|---|
| Backend | Python FastAPI | **TypeScript NestJS** |
| AI | Python (نفس الـ Backend) | **Python FastAPI — Service منفصل** |
| Frontend | Next.js (TypeScript) | Next.js (TypeScript) — **نفس اللغة** |

## 2. المقارنة

### السرعة (Performance)
- **NestJS:** Node Event Loop — ممتاز للـ I/O الكتير (شات، WebSocket، Webhooks، API) — آلاف الطلبات المتزامنة من غير Threads — أسرع في الـ API العادي
- **FastAPI:** Async Python — سريع جداً في الـ API برضه — بس أبطأ في الـ CPU-Bound (تحويل صوت، تحليل صور) — وده أصلاً هيروح للـ AI Service
- **الخلاصة:** في الـ API العادي الفرق صغير — في الـ Realtime (شات/صوت) NestJS أحسن شوية

### الـ Security
- **الاتنين متساويين تقريباً** — الـ Security مش في اللغة، في التصميم: JWT، Roles، Tenant Isolation، Validation، Rate Limit — وكلها موجودة في الاتنين
- **NestJS:** Guards + Interceptors + Pipes — منظمة وجاهزة — و TypeScript بيمنع أخطاء كتير وقت الـ Compile
- **FastAPI:** Pydantic قوي جداً في الـ Validation — و Dependencies منظمة
- **الخلاصة:** مفيش فرق جوهري — اللي يفرق هو التنفيذ والـ Tests

### الـ Scalability
- **NestJS:** Modular Monolith جاهز — كل Module (Inbox/Booking/Billing) منفصل — وأي Module يتفصل Microservice بعدين من غير ما نغير الـ API — و TypeScript بيسهل الـ Refactor لما المشروع يكبر
- **FastAPI:** Modular برضه — بس الـ Refactor في Python أصعب من TypeScript لما الكود يكبر (مفيش Types صارمة زي TypeScript)
- **الخلاصة:** NestJS أسهل في التوسع لما الفريق يكبر

### سرعة التطوير + الفريق
- **NestJS:** **لغة واحدة (TypeScript) للـ Frontend والـ Backend** — نفس الـ Types، نفس الـ Validation (Zod)، نفس المطور يقدر يشتغل في الاتنين — وتوظيف مطورين JS/TS أسهل في السعودية ومصر
- **FastAPI:** لغتين (TypeScript + Python) — كل مطور متخصص في حتة — وتبديل بينهم أبطأ
- **الخلاصة:** NestJS أسرع في التطوير والتوظيف

### الـ AI
- **Python هو ملك الـ AI** — كل مكتبات الـ LLM والـ STT/TTS والـ RAG بايثون أولاً (LangChain، OpenAI SDK، Whisper، pgvector) — فـ AI بايثون صح 100%
- **في الخيار B:** الـ AI Service بايثون منفصل — يتكلم مع الـ Backend عن طريق API داخلي (Internal API + Service Token) — والـ Frontend ما يكلموش مباشرة أبداً

## 3. التوصية — الخيار B (NestJS + Python AI)

**Backend الرئيسي: NestJS (TypeScript)**
- Modules: Auth, Tenants, Branches, Inbox, Booking, Billing, Campaigns, Cases, Tracking, Finance
- DB: PostgreSQL + Prisma / TypeORM (Prisma أنسب — Types أوتوماتيك)
- Validation: Zod (نفس الـ Frontend) + class-validator
- Auth: JWT + Refresh في HTTP-only Cookie — نفس الـ Spec
- Queue: BullMQ + Redis (بدل ARQ — ARQ بايثون، وBullMQ هو المقابل في Node)
- Realtime: WebSocket (Socket.io) للإنبوكس والـ Live Tracking

**AI Service: Python FastAPI (منفصل)**
- LLM: OpenAI GPT-4o/5 + Function Calling + RAG (pgvector)
- STT: Whisper — TTS: ElevenLabs/Google
- يشتغل كـ Internal Service بس — الـ Backend هو اللي يكلمه — والـ Frontend ما يشوفوش
- Endpoints داخلية: `/internal/ai/chat` `/internal/ai/transcribe` `/internal/ai/synthesize` — بـ Service Token + IP داخلي بس

**التكلفة الإضافية في الخيار B:**
- Service تاني يتدبلوي — و API داخلي بينهم — و Auth بين الـ Services — بس دي تكلفة صغيرة قدام مكسب لغة واحدة في الـ Main Backend

## 4. اللي هيتغير في الخطة لو ثبتنا B
- الـ Backend Stack في الـ Plan + الـ Repo README يتغير من FastAPI لـ NestJS
- ARQ يتبدل بـ BullMQ + Redis
- SQLModel/Alembic يتبدلوا بـ Prisma
- الـ Auth Spec والـ Security والـ Tenant/Branch Isolation — **زي ما هي** — مفيش تغيير في القواعد
- الـ AI Spec — **زي ما هو** — بس في Service منفصل

## 5. القرار — محتاج موافقة أحمد
- **مقترح:** نثبت **B — NestJS + Python AI**
- **لو أحمد وافق:** أحدث الخطة + الـ Repo README + كل ملفات الـ Stack — وأبدأ Foundation بـ NestJS
- **لو أحمد فضل FastAPI:** نكمل بالخيار A — مفيش مشكلة — الاتنين يشتغلوا
