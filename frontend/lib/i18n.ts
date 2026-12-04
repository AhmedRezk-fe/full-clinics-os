// i18n — t('keyword') ONLY. No `if (lang === ...)` anywhere.
// Dictionaries per locale; Saudi Arabic (ar-SA) is the default in Saudi.
export type Locale = 'ar-SA' | 'ar-EG' | 'ar-AE' | 'ar' | 'en';

const arBase = {
  'app.name': 'كلايد — نظام العيادات', 'app.tagline': 'مفيش مريض يضيع من عيادتك تاني',
  'common.loading': 'جاري التحميل…',
  'booking.title': 'الحجوزات', 'booking.day': 'اليوم', 'booking.empty': 'مفيش حجوزات في اليوم ده',
  'booking.new': 'حجز جديد', 'booking.doctor_id': 'معرّف الدكتور', 'booking.service_id': 'معرّف الخدمة',
  'booking.patient_id': 'معرّف المريض', 'booking.branch_id': 'معرّف الفرع', 'booking.invalid_time': 'الوقت غير صحيح',
  'booking.conflict': 'الدكتور محجوز في الوقت ده — اختار وقت تاني',
  'booking.accept': 'قبول', 'booking.reject': 'رفض', 'booking.check_in': 'تسجيل وصول',
  'booking.complete': 'إتمام', 'booking.no_show': 'لم يحضر', 'booking.cancel': 'إلغاء',
  'inbox.title': 'الإنبوكس', 'inbox.ai_mode': 'وضع الذكاء الاصطناعي', 'inbox.reply': 'اكتب ردك…',
  'inbox.send': 'إرسال', 'inbox.card_doctor': 'كارت الدكتور', 'inbox.card_calendar': 'كارت التقويم',
};
const enBase = {
  'app.name': 'CLADE — Clinics OS', 'app.tagline': 'No patient lost from your clinic again',
  'common.loading': 'Loading…',
  'booking.title': 'Bookings', 'booking.day': 'Day', 'booking.empty': 'No bookings on this day',
  'booking.new': 'New booking', 'booking.doctor_id': 'Doctor ID', 'booking.service_id': 'Service ID',
  'booking.patient_id': 'Patient ID', 'booking.branch_id': 'Branch ID', 'booking.invalid_time': 'Invalid time',
  'booking.conflict': 'Doctor is already booked at this time — pick another slot',
  'booking.accept': 'Accept', 'booking.reject': 'Reject', 'booking.check_in': 'Check in',
  'booking.complete': 'Complete', 'booking.no_show': 'No-show', 'booking.cancel': 'Cancel',
  'inbox.title': 'Inbox', 'inbox.ai_mode': 'AI mode', 'inbox.reply': 'Write your reply…',
  'inbox.send': 'Send', 'inbox.card_doctor': 'Doctor card', 'inbox.card_calendar': 'Calendar card',
};
const dictionaries: Record<Locale, Record<string, string>> = {
  'ar-SA': { ...arBase, 'booking.book_now': 'احجز موعدك' },
  'ar-EG': { ...arBase, 'booking.book_now': 'احجز معادك' },
  'ar-AE': { ...arBase, 'booking.book_now': 'احجز موعدك' },
  ar: { ...arBase, 'booking.book_now': 'احجز موعدك' },
  en: { ...enBase, 'booking.book_now': 'Book Now' },
};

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
