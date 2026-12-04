// i18n — t('keyword') ONLY. No `if (lang === ...)` anywhere.
// Dictionaries per locale; Saudi Arabic (ar-SA) is the default in Saudi.
export type Locale = 'ar-SA' | 'ar-EG' | 'ar-AE' | 'ar' | 'en';

const arBase = { 'app.name': 'كلايد — نظام العيادات', 'app.tagline': 'مفيش مريض يضيع من عيادتك تاني' };
const dictionaries: Record<Locale, Record<string, string>> = {
  'ar-SA': { ...arBase, 'booking.book_now': 'احجز موعدك' },
  'ar-EG': { ...arBase, 'booking.book_now': 'احجز معادك' },
  'ar-AE': { ...arBase, 'booking.book_now': 'احجز موعدك' },
  ar: { ...arBase, 'booking.book_now': 'احجز موعدك' },
  en: { 'app.name': 'CLADE — Clinics OS', 'app.tagline': 'No patient lost from your clinic again', 'booking.book_now': 'Book Now' },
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
