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

export type Locale = 'ar-SA' | 'ar-SA-Hejazi' | 'ar-EG' | 'ar-AE' | 'ar' | 'en';
export const ALL_LOCALES: Locale[] = ['ar-SA', 'ar-SA-Hejazi', 'ar-EG', 'ar-AE', 'ar', 'en'];

const arBase = {
  ...websiteAr, ...financeAr, ...emrAr, ...qaAr, ...insuranceAr, ...googleAr,
  'app.name': 'كلايد — نظام العيادات', 'app.tagline': 'مفيش مريض يضيع من عيادتك تاني',
  'common.loading': 'جاري التحميل…', 'common.currency_sar': 'ر.س',
  'common.all_branches': 'كل الفروع', 'common.error_loading': 'حصل خطأ أثناء التحميل — حاول تاني', 'common.retry': 'إعادة المحاولة',
  'booking.reason_staff': 'قرار موظف الاستقبال',
  'booking.title': 'الحجوزات', 'booking.day': 'اليوم', 'booking.empty': 'مفيش حجوزات في اليوم ده',
  'booking.new': 'حجز جديد', 'booking.doctor_id': 'معرّف الدكتور', 'booking.service_id': 'معرّف الخدمة',
  'booking.patient_id': 'معرّف المريض', 'booking.branch_id': 'معرّف الفرع', 'booking.invalid_time': 'الوقت غير صحيح',
  'booking.conflict': 'الدكتور محجوز في الوقت ده — اختار وقت تاني',
  'booking.accept': 'قبول', 'booking.reject': 'رفض', 'booking.check_in': 'تسجيل وصول',
  'booking.complete': 'إتمام', 'booking.no_show': 'لم يحضر', 'booking.cancel': 'إلغاء',
  'inbox.title': 'الإنبوكس', 'inbox.ai_mode': 'وضع الذكاء الاصطناعي', 'inbox.reply': 'اكتب ردك…',
  'inbox.send': 'إرسال', 'inbox.card_doctor': 'كارت الدكتور', 'inbox.card_calendar': 'كارت التقويم',
  'billing.title': 'الفوترة', 'billing.invoices': 'الفواتير', 'billing.empty': 'مفيش فواتير لسه',
  'billing.new': 'فاتورة جديدة', 'billing.subtotal': 'المجموع', 'billing.vat': 'الضريبة (15%)',
  'billing.total': 'الإجمالي', 'billing.paid': 'المدفوع', 'billing.remaining': 'المتبقي',
  'billing.pay': 'تسجيل دفعة', 'billing.pay_link': 'رابط الدفع', 'billing.copy_link': 'نسخ الرابط',
  'billing.refund': 'استرجاع', 'billing.refund_reason': 'سبب الاسترجاع', 'billing.method': 'طريقة الدفع',
  'billing.cash': 'كاش', 'billing.mada': 'مدى', 'billing.split_hint': 'ممكن تدفع كاش + مدى — كل جزء بيتسجل لوحده',
  'billing.revenue_by_source': 'الإيراد حسب المصدر',
  'campaigns.title': 'الحملات', 'campaigns.new': 'حملة جديدة', 'campaigns.empty': 'مفيش حملات لسه',
  'campaigns.template': 'القالب', 'campaigns.audience': 'الجمهور', 'campaigns.estimate': 'تقدير التكلفة',
  'campaigns.send': 'إرسال', 'campaigns.funnel': 'القمع', 'campaigns.sent': 'أُرسلت',
  'campaigns.delivered': 'وصلت', 'campaigns.read': 'اتقرأت', 'campaigns.replied': 'ردوا',
  'campaigns.booked': 'حجزوا', 'campaigns.revenue': 'الإيراد', 'campaigns.cost': 'التكلفة',
  'campaigns.schedule': 'جدولة', 'campaigns.per_message': ' / رسالة', 'campaigns.per_booking': ' / حجز', 'campaigns.consent_note': 'الحملة بتروح بس للمرضى اللي وافقوا على التسويق — واللي عملوا إلغاء اشتراك مش هيوصلهم حاجة',
  'reminders.title': 'التذكيرات', 'reminders.schedule': 'جدولة التذكيرات',
};
const enBase = {
  ...websiteEn, ...financeEn, ...emrEn, ...qaEn, ...insuranceEn, ...googleEn,
  'app.name': 'CLADE — Clinics OS', 'app.tagline': 'No patient lost from your clinic again',
  'common.loading': 'Loading…', 'common.currency_sar': 'SAR',
  'common.all_branches': 'All branches', 'common.error_loading': 'Failed to load — try again', 'common.retry': 'Retry',
  'booking.reason_staff': 'Reception staff decision',
  'booking.title': 'Bookings', 'booking.day': 'Day', 'booking.empty': 'No bookings on this day',
  'booking.new': 'New booking', 'booking.doctor_id': 'Doctor ID', 'booking.service_id': 'Service ID',
  'booking.patient_id': 'Patient ID', 'booking.branch_id': 'Branch ID', 'booking.invalid_time': 'Invalid time',
  'booking.conflict': 'Doctor is already booked at this time — pick another slot',
  'booking.accept': 'Accept', 'booking.reject': 'Reject', 'booking.check_in': 'Check in',
  'booking.complete': 'Complete', 'booking.no_show': 'No-show', 'booking.cancel': 'Cancel',
  'inbox.title': 'Inbox', 'inbox.ai_mode': 'AI mode', 'inbox.reply': 'Write your reply…',
  'inbox.send': 'Send', 'inbox.card_doctor': 'Doctor card', 'inbox.card_calendar': 'Calendar card',
  'billing.title': 'Billing', 'billing.invoices': 'Invoices', 'billing.empty': 'No invoices yet',
  'billing.new': 'New invoice', 'billing.subtotal': 'Subtotal', 'billing.vat': 'VAT (15%)',
  'billing.total': 'Total', 'billing.paid': 'Paid', 'billing.remaining': 'Remaining',
  'billing.pay': 'Record payment', 'billing.pay_link': 'Payment link', 'billing.copy_link': 'Copy link',
  'billing.refund': 'Refund', 'billing.refund_reason': 'Refund reason', 'billing.method': 'Payment method',
  'billing.cash': 'Cash', 'billing.mada': 'mada', 'billing.split_hint': 'Split cash + mada — each part is recorded separately',
  'billing.revenue_by_source': 'Revenue by source',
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

// TODO (Slice 1): resolve the locale from the URL / user choice / CF-IPCountry.
export function t(key: string, locale: Locale = defaultLocale()): string {
  return dictionaries[locale][key] ?? dictionaries['ar'][key] ?? key;
}
