# CLADE — Authentication Spec
## Google + Apple + Email/Password — Sign-up خطوتين — HTTP-only Cookies

## 1. طرق الدخول — 3 طرق، حساب واحد

| الطريقة | إزاي؟ | ملاحظات |
|---|---|---|
| **Google** | OAuth 2.0 + PKCE — زر "Continue with Google" | نأخذ Email + Name + Avatar بس — مفيش صلاحيات زيادة |
| **Apple** | Sign in with Apple — زر "Continue with Apple" | نأخذ Email (ممكن يكون Relay مخفي) + Name — أول مرة بس Apple يبعت الاسم |
| **Email + Password** | Email + Password — عادي خالص | Password: 8+ حرف، حرف كبير + صغير + رقم — Hashed بـ Argon2id (مش bcrypt القديم) — ممنوع تخزين Password Plaintext أبداً |

### ربط الحسابات
- لو سجل بـ Google وبعدين دخل بـ Apple بنفس الـ Email — **نفس الحساب** — نربط الطريقتين على نفس الـ User
- لو سجل بـ Email/Password وبعدين دخل بـ Google بنفس الـ Email — نطلب منه **تأكيد** (يدخل الـ Password مرة واحدة) وبعدين نربط — عشان محدش يسرق حساب حد بـ Google

## 2. الـ Sign-up — خطوتين زي ما أحمد قال

### Step 1 — الـ Email بس (لـ Email/Password بس)
- **الحقل الوحيد:** Email
- **اللي بعده:**
  - **لو Email/Password:** يبعت OTP 6 أرقام على الـ Email — أو لينك تأكيد — وبعدين يدخل Password في Step 2
- **ليه Email بس الأول؟** عشان ما نطلبش بيانات كتير قبل ما نتأكد إن الـ Email حقيقي — ولو مكملش، عندنا Email نرجع نكلمه بيه

### Google / Apple — يتعدى Step 1 على طول
- **لو دخل بـ Gmail / Google / Apple — يتعدى Step 1 خالص** — لأن Google/Apple بيدونا الـ Email مؤكد أصلاً — مفيش داعي نسأله عنه تاني
- **يدخل على طول على Step 2 — يكمل بياناته** — الاسم، الجوال، اسم العيادة، التخصص، المدينة
- **يعني:** Step 1 للـ Email/Password بس — و Google/Apple يبدأوا من Step 2

### Step 2 — يكمل بياناته (Next Step)
- **كل الطرق بتروح هنا** — Email/Password بعد Step 1، و Google/Apple على طول من غير Step 1
- **الحقول:**
  - الاسم الكامل (من Google/Apple يتعبى أوتوماتيك — يقدر يعدله)
  - رقم الجوال السعودي (+966 5x xxx xxxx) — مع OTP تأكيد بالـ SMS (اختياري في البداية، إجباري قبل أول دفعة)
  - اسم العيادة + التخصص (أسنان / جلدية / ...) + المدينة
  - Password (لو داخل بـ Email/Password — ولسه ما عملوش في Step 1)
- **بعد Step 2:** الحساب يتفعل — ويدخل الداشبورد — ويبدأ Onboarding (اربط واتساب → استورد دكاترة → ...)

### لو دخل بـ Google/Apple وبياناته كاملة أصلاً؟
- يدخل الداشبورد على طول — من غير Step 2 — إلا لو ناقصه حقل إجباري (اسم العيادة مثلاً) — وقتها يروح Step 2 للحقل الناقص بس

## 3. الـ Tokens — HTTP-only (زي ما أحمد قال)

### القاعدة: مفيش Token في LocalStorage أبداً
| Token | فين؟ | مدة | ليه؟ |
|---|---|---|---|
| **Access Token (JWT)** | **في الـ Memory بس** (React State) — يضيع لو عمل Refresh للصفحة | **15 دقيقة** | قصير — لو اتسرق، يموت بسرعة |
| **Refresh Token** | **HTTP-only Cookie** — `Secure` + `SameSite=Lax` + `Path=/api/auth/refresh` — **JS ما يقدرش يقراه** | **30 يوم** (قابل للإلغاء) | طويل — بس محمي من XSS — والـ Backend يقدر يلغيه |
| **CSRF Token** | Cookie عادي + Header `X-CSRF-Token` في كل Mutation | مع الـ Session | عشان الـ Refresh Cookie ما يتسرقش بـ CSRF |

### الـ Flow
1. Login → Backend يرجع Access Token في الـ Response Body (يتحفظ في Memory) + Refresh Token في HTTP-only Cookie
2. كل Request للـ API: `Authorization: Bearer <Access Token>` — من الـ Memory
3. Access Token خلص (15 دقيقة) → Frontend يطلب `/api/auth/refresh` — الـ Cookie يتبعت أوتوماتيك — Backend يرجع Access Token جديد
4. Logout → Backend يلغي الـ Refresh Token من الـ DB — ويمسح الـ Cookie — والـ Access Token يموت لوحده بعد 15 دقيقة

### ليه HTTP-only؟
- **XSS ما يقدرش يسرق الـ Refresh Token** — لأن JS ما يشوفش الـ Cookie أصلاً
- **Access Token في Memory** — لو الصفحة اتقفلت، يضيع — والـ Refresh يجيب واحد جديد
- **Rotation:** كل Refresh يطلع Refresh Token جديد ويلغي القديم — لو اتسرق واحد قديم، يتكشف (Reuse Detection → نلغي كل الـ Sessions)

## 4. Security — الأفضل

- **PKCE + State** في Google/Apple OAuth — ممنوع OAuth من غيرهم
- **Rate Limit:** 5 محاولات Login فاشلة → Lock 15 دقيقة — و OTP: 5 محاولات → OTP جديد
- **OTP:** 6 أرقام، Hashed، Single-use، ينتهي في 10 دقايق — ممنوع OTP في الـ Logs
- **Reset Password:** Token ينتهي في 1 ساعة — Single-use — **وما يعملش Login أوتوماتيك بعد الـ Reset** — يدخل بالـ Password الجديد بنفسه
- **2FA (V2):** TOTP App (Google Authenticator) — للـ Owner/Admin — اختياري في V1، إجباري في Pro+
- **Sessions:** كل جهاز له Session — من Settings يقدر يشوف الأجهزة ويلغي أي جهاز
- **Audit Log:** كل Login / Logout / Reset / ربط حساب — يتسجل (مين، إمتى، IP، جهاز)
- **Password:** Argon2id — ممنوع MD5/SHA1/bcrypt الضعيف — وممنوع Password في الـ Logs أو الـ Error Messages
- **Email Verification:** إجباري قبل أي دفعة أو ربط واتساب — لو ما أكدش Email في 24 ساعة، الحساب يتقفل مؤقتاً لحد ما يأكده
