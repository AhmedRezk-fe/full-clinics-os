// i18n — t('keyword') ONLY. No `if (lang === ...)` anywhere.
// Dictionaries per locale; Saudi Arabic (ar-SA) is the default in Saudi.
// Feature-owned keys live in features/<feature>/i18n/ and are merged here
// (shared i18n setup) so t() stays the single lookup for every feature.
import { websiteAr, websiteEn } from '@/features/website/i18n/website.i18n';
import { financeAr, financeEn } from '@/features/finance/i18n/finance.i18n';
import { emrAr, emrEn } from '@/features/emr/i18n/emr.i18n';
import { qaAr, qaEn } from '@/features/qa/i18n/qa.i18n';
import { insuranceAr, insuranceEn } from '@/features/insurance/i18n/insurance.i18n';
import { googleAr, googleEn } from '@/features/google/i18n/google.i18n';
import { shellAr, shellEn } from '@/features/shell/i18n/shell.i18n';
import { authAr, authEn } from '@/features/auth/i18n/auth.i18n';
import { overviewAr, overviewEn } from '@/features/overview/i18n/overview.i18n';
import { uiAr, uiEn } from '@/features/ui/i18n/ui.i18n';

export type Locale = 'ar-SA' | 'ar-SA-Hejazi' | 'ar-EG' | 'ar-AE' | 'ar' | 'en';
export const ALL_LOCALES: Locale[] = ['ar-SA', 'ar-SA-Hejazi', 'ar-EG', 'ar-AE', 'ar', 'en'];

const arBase = {
  ...websiteAr, ...financeAr, ...emrAr, ...qaAr, ...insuranceAr, ...googleAr, ...shellAr, ...authAr, ...overviewAr, ...uiAr,
  'app.name': 'كلايد — نظام العيادات', 'app.tagline': 'مفيش مريض يضيع من عيادتك تاني',
  'common.loading': 'جاري التحميل…', 'common.currency_sar': 'ر.س',
  'common.all_branches': 'كل الفروع', 'common.error_loading': 'حصل خطأ أثناء التحميل — حاول تاني', 'common.retry': 'إعادة المحاولة',
  'common.error': 'حصل خطأ — حاول تاني',
  'common.all': 'الكل', 'common.choose': 'اختار…',
  'status.pending': 'مستني التأكيد', 'status.accepted': 'تم القبول', 'status.rejected': 'مرفوض',
  'status.cancelled': 'ملغي', 'status.rescheduled': 'اتأجل', 'status.checked_in': 'وصل',
  'status.no_show': 'لم يحضر', 'status.completed': 'تم',
  'status.issued': 'صادرة', 'status.paid': 'مدفوعة', 'status.partially_paid': 'مدفوعة جزئياً',
  'status.draft': 'مسودة', 'status.sent': 'أُرسلت', 'status.open': 'مفتوحة', 'status.closed': 'مغلقة',
  'booking.reason_staff': 'قرار موظف الاستقبال',
  'booking.title': 'الحجوزات', 'booking.day': 'اليوم', 'booking.empty': 'مفيش حجوزات في اليوم ده',
  'booking.new': 'حجز جديد', 'booking.doctor_id': 'معرّف الدكتور', 'booking.service_id': 'معرّف الخدمة',
  'booking.patient_id': 'معرّف المريض', 'booking.branch_id': 'معرّف الفرع', 'booking.invalid_time': 'الوقت غير صحيح',
  'booking.conflict': 'الدكتور محجوز في الوقت ده — اختار وقت تاني',
  'booking.reschedule': 'تأجيل موعد',
  'booking.accept': 'قبول', 'booking.reject': 'رفض', 'booking.check_in': 'تسجيل وصول',
  'booking.complete': 'إتمام', 'booking.no_show': 'لم يحضر', 'booking.cancel': 'إلغاء',
  'inbox.title': 'الإنبوكس', 'inbox.ai_mode': 'وضع الذكاء الاصطناعي', 'inbox.reply': 'اكتب ردك…',
  'inbox.mode_ai_active': 'الذكاء الاصطناعي بيرد', 'inbox.mode_suggest': 'الذكاء الاصطناعي بيقترح بس',
  'inbox.mode_human': 'موظف بشري بيرد', 'inbox.mode_paused': 'الذكاء الاصطناعي متوقف',
  'inbox.empty': 'مفيش محادثات لسه', 'inbox.select': 'اختار محادثة من الشمال',
  'inbox.send': 'إرسال', 'inbox.card_doctor': 'كارت الدكتور', 'inbox.card_calendar': 'كارت التقويم',
  'billing.title': 'الفوترة', 'billing.invoices': 'الفواتير', 'billing.empty': 'مفيش فواتير لسه',
  'billing.new': 'فاتورة جديدة', 'billing.subtotal': 'المجموع', 'billing.vat': 'الضريبة (15%)',
  'billing.total': 'الإجمالي', 'billing.paid': 'المدفوع', 'billing.remaining': 'المتبقي',
  'billing.pay': 'تسجيل دفعة', 'billing.pay_link': 'رابط الدفع', 'billing.copy_link': 'نسخ الرابط',
  'billing.refund': 'استرجاع', 'billing.refund_reason': 'سبب الاسترجاع', 'billing.method': 'طريقة الدفع',
  'billing.cash': 'كاش', 'billing.mada': 'مدى', 'billing.split_hint': 'ممكن تدفع كاش + مدى — كل جزء بيتسجل لوحده',
  'billing.revenue_by_source': 'الإيراد حسب المصدر',
  'billing.bookings': 'حجز', 'billing.seller': 'اسم البائع (العيادة)', 'billing.line_description': 'البيان',
  'billing.m_cash': 'كاش', 'billing.m_mada': 'مدى', 'billing.m_visa': 'فيزا', 'billing.m_mastercard': 'ماستركارد',
  'billing.m_apple_pay': 'أبل باي', 'billing.m_stc_pay': 'STC Pay',
  'campaigns.title': 'الحملات', 'campaigns.new': 'حملة جديدة', 'campaigns.empty': 'مفيش حملات لسه',
  'campaigns.template': 'القالب', 'campaigns.audience': 'الجمهور', 'campaigns.estimate': 'تقدير التكلفة',
  'campaigns.send': 'إرسال', 'campaigns.funnel': 'القمع', 'campaigns.sent': 'أُرسلت',
  'campaigns.delivered': 'وصلت', 'campaigns.read': 'اتقرأت', 'campaigns.replied': 'ردوا',
  'campaigns.booked': 'حجزوا', 'campaigns.revenue': 'الإيراد', 'campaigns.cost': 'التكلفة',
  'campaigns.schedule': 'جدولة', 'campaigns.per_message': ' / رسالة', 'campaigns.per_booking': ' / حجز', 'campaigns.consent_note': 'الحملة بتروح بس للمرضى اللي وافقوا على التسويق — واللي عملوا إلغاء اشتراك مش هيوصلهم حاجة',
  'reminders.title': 'التذكيرات', 'reminders.schedule': 'جدولة التذكيرات',
};
const enBase = {
  ...websiteEn, ...financeEn, ...emrEn, ...qaEn, ...insuranceEn, ...googleEn, ...shellEn, ...authEn, ...overviewEn, ...uiEn,
  'app.name': 'CLADE — Clinics OS', 'app.tagline': 'No patient lost from your clinic again',
  'common.loading': 'Loading…', 'common.currency_sar': 'SAR',
  'common.all_branches': 'All branches', 'common.error_loading': 'Failed to load — try again', 'common.retry': 'Retry',
  'common.error': 'Something went wrong — try again',
  'common.all': 'All', 'common.choose': 'Choose…',
  'status.pending': 'Pending', 'status.accepted': 'Accepted', 'status.rejected': 'Rejected',
  'status.cancelled': 'Cancelled', 'status.rescheduled': 'Rescheduled', 'status.checked_in': 'Checked in',
  'status.no_show': 'No-show', 'status.completed': 'Completed',
  'status.issued': 'Issued', 'status.paid': 'Paid', 'status.partially_paid': 'Partially paid',
  'status.draft': 'Draft', 'status.sent': 'Sent', 'status.open': 'Open', 'status.closed': 'Closed',
  'booking.reason_staff': 'Reception staff decision',
  'booking.title': 'Bookings', 'booking.day': 'Day', 'booking.empty': 'No bookings on this day',
  'booking.new': 'New booking', 'booking.doctor_id': 'Doctor ID', 'booking.service_id': 'Service ID',
  'booking.patient_id': 'Patient ID', 'booking.branch_id': 'Branch ID', 'booking.invalid_time': 'Invalid time',
  'booking.conflict': 'Doctor is already booked at this time — pick another slot',
  'booking.reschedule': 'Reschedule',
  'booking.accept': 'Accept', 'booking.reject': 'Reject', 'booking.check_in': 'Check in',
  'booking.complete': 'Complete', 'booking.no_show': 'No-show', 'booking.cancel': 'Cancel',
  'inbox.title': 'Inbox', 'inbox.ai_mode': 'AI mode', 'inbox.reply': 'Write your reply…',
  'inbox.mode_ai_active': 'AI replies', 'inbox.mode_suggest': 'AI suggests only',
  'inbox.mode_human': 'Human replies', 'inbox.mode_paused': 'AI paused',
  'inbox.empty': 'No conversations yet', 'inbox.select': 'Pick a conversation from the list',
  'inbox.send': 'Send', 'inbox.card_doctor': 'Doctor card', 'inbox.card_calendar': 'Calendar card',
  'billing.title': 'Billing', 'billing.invoices': 'Invoices', 'billing.empty': 'No invoices yet',
  'billing.new': 'New invoice', 'billing.subtotal': 'Subtotal', 'billing.vat': 'VAT (15%)',
  'billing.total': 'Total', 'billing.paid': 'Paid', 'billing.remaining': 'Remaining',
  'billing.pay': 'Record payment', 'billing.pay_link': 'Payment link', 'billing.copy_link': 'Copy link',
  'billing.refund': 'Refund', 'billing.refund_reason': 'Refund reason', 'billing.method': 'Payment method',
  'billing.cash': 'Cash', 'billing.mada': 'mada', 'billing.split_hint': 'Split cash + mada — each part is recorded separately',
  'billing.revenue_by_source': 'Revenue by source',
  'billing.bookings': 'bookings', 'billing.seller': 'Seller name (clinic)', 'billing.line_description': 'Description',
  'billing.m_cash': 'Cash', 'billing.m_mada': 'mada', 'billing.m_visa': 'Visa', 'billing.m_mastercard': 'Mastercard',
  'billing.m_apple_pay': 'Apple Pay', 'billing.m_stc_pay': 'STC Pay',
  'campaigns.title': 'Campaigns', 'campaigns.new': 'New campaign', 'campaigns.empty': 'No campaigns yet',
  'campaigns.template': 'Template', 'campaigns.audience': 'Audience', 'campaigns.estimate': 'Cost estimate',
  'campaigns.send': 'Send', 'campaigns.funnel': 'Funnel', 'campaigns.sent': 'Sent',
  'campaigns.delivered': 'Delivered', 'campaigns.read': 'Read', 'campaigns.replied': 'Replied',
  'campaigns.booked': 'Booked', 'campaigns.revenue': 'Revenue', 'campaigns.cost': 'Cost',
  'campaigns.schedule': 'Schedule', 'campaigns.per_message': ' / message', 'campaigns.per_booking': ' / booking', 'campaigns.consent_note': 'Campaigns go only to patients who consented to marketing — opt-outs never receive anything',
  'reminders.title': 'Reminders', 'reminders.schedule': 'Schedule reminders',
};
const dictionaries: Record<Locale, Record<string, string>> = {
  'ar-SA': { ...arBase, 'booking.book_now': 'احجز موعدك' },
  // Hejazi (Jeddah/Makkah): same keys as Najdi, Hejazi wording where it differs.
  'ar-SA-Hejazi': { ...arBase, 'booking.book_now': 'احجز موعدك', 'booking.new': 'حجز جديد', 'inbox.reply': 'اكتب ردك…' },
  'ar-EG': { ...arBase, 'booking.book_now': 'احجز معادك' },
  'ar-AE': { ...arBase, 'booking.book_now': 'احجز موعدك' },
  ar: { ...arBase, 'booking.book_now': 'احجز موعدك' },
  en: { ...enBase, 'booking.book_now': 'Book Now' },
};
// Exported for the i18n completeness check (CI/test): every key must exist
// in EVERY locale — a page shipped in one language only is incomplete.
export const localeDictionaries = dictionaries;

export function defaultLocale(): Locale {
  return 'ar-SA';
}

export function isRtl(locale: Locale): boolean {
  return locale !== 'en';
}

// The user's choice (Topbar selector) is persisted in TWO places that must
// agree: localStorage (client getLocale) and a cookie (server layout reads
// it, so <html lang/dir> matches on the first render). localStorage alone
// cannot work: the server never sees it, so after a reload the server kept
// rendering ar-SA (RTL) while client components rendered the stored locale
// — English strings in an RTL layout + a hydration mismatch. The cookie is
// the single source the server can read; localStorage stays as the fast
// client fallback. Locale-from-URL is a later slice.
const LOCALE_KEY = 'clade-locale';
export const LOCALE_COOKIE = LOCALE_KEY;
export function resolveLocale(stored: string | null | undefined): Locale {
  return (ALL_LOCALES as string[]).includes(stored ?? '') ? (stored as Locale) : defaultLocale();
}
export function getLocale(): Locale {
  if (typeof window === 'undefined') return defaultLocale();
  const cookie = document.cookie
    .split('; ')
    .find((c) => c.startsWith(`${LOCALE_COOKIE}=`))
    ?.slice(LOCALE_COOKIE.length + 1);
  return resolveLocale(cookie ?? window.localStorage.getItem(LOCALE_KEY));
}
export function setLocale(locale: Locale): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(LOCALE_KEY, locale);
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; SameSite=Lax`;
  window.location.reload();
}

export function t(key: string, locale?: Locale): string {
  const l = locale ?? getLocale();
  return dictionaries[l][key] ?? dictionaries['ar'][key] ?? key;
}
