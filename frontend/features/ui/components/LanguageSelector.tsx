// Shared language selector — R1 redesign. Used by the dashboard Topbar
// and by the marketing/clinic headers (R2/R4) so every surface inherits
// the same 6-locale switcher. Language names are proper nouns (same in all
// locales). Switching reloads the page so server + client render the same
// locale (existing setLocale behaviour).
'use client';
import { ALL_LOCALES, getLocale, setLocale, t, type Locale } from '@/lib/i18n';

export const LOCALE_LABELS: Record<Locale, string> = {
  'ar-SA': 'العربية (السعودية)',
  'ar-SA-Hejazi': 'العربية (حجازي)',
  'ar-EG': 'العربية (مصرية)',
  'ar-AE': 'العربية (إماراتية)',
  ar: 'العربية',
  en: 'English',
};

export function LanguageSelector({ className = '' }: { className?: string }) {
  return (
    <select
      className={`select w-auto ${className}`.trim()}
      aria-label={t('ui.language')}
      value={getLocale()}
      onChange={(e) => setLocale(e.target.value as Locale)}
    >
      {ALL_LOCALES.map((l) => (
        <option key={l} value={l}>
          {LOCALE_LABELS[l]}
        </option>
      ))}
    </select>
  );
}
