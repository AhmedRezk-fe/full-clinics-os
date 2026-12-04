import { describe, expect, it } from 'vitest';
import { ALL_LOCALES, localeDictionaries, resolveLocale } from '../i18n';

// Global i18n completeness — the rule from the Full-Test Protocol: CI fails
// if ANY key is missing in ANY locale. Arabic dialects spread arBase, so
// their key sets are identical by construction; the real risk is enBase
// drifting from arBase, which this test catches. t() falls back to Arabic
// silently, so a missing English key would ship unnoticed without this.
describe('i18n completeness — all 6 locales', () => {
  it('every locale has exactly the same keys', () => {
    const byLocale = ALL_LOCALES.map((l) => Object.keys(localeDictionaries[l]).sort());
    const base = byLocale[0];
    expect(base.length).toBeGreaterThan(0);
    for (let i = 1; i < byLocale.length; i++) {
      expect(byLocale[i]).toEqual(base);
    }
  });

  it('no empty translations in any locale', () => {
    for (const locale of ALL_LOCALES) {
      for (const [key, value] of Object.entries(localeDictionaries[locale])) {
        expect(value.trim().length, `${locale}:${key}`).toBeGreaterThan(0);
      }
    }
  });

  it('website + finance feature keys are included in every locale', () => {
    for (const locale of ALL_LOCALES) {
      const dict = localeDictionaries[locale];
      expect(Object.keys(dict).some((k) => k.startsWith('website.'))).toBe(true);
      expect(Object.keys(dict).some((k) => k.startsWith('finance.'))).toBe(true);
    }
  });

  it('slice 5 feature keys (qa + insurance + google) are included in every locale', () => {
    for (const locale of ALL_LOCALES) {
      const dict = localeDictionaries[locale];
      expect(Object.keys(dict).some((k) => k.startsWith('qa.'))).toBe(true);
      expect(Object.keys(dict).some((k) => k.startsWith('insurance.'))).toBe(true);
      expect(Object.keys(dict).some((k) => k.startsWith('google.'))).toBe(true);
    }
  });
});

describe('resolveLocale — cookie value to locale (R1 fix)', () => {
  it('returns the stored locale when valid', () => {
    expect(resolveLocale('en')).toBe('en');
    expect(resolveLocale('ar-EG')).toBe('ar-EG');
  });

  it('falls back to the Saudi default for missing/invalid values', () => {
    expect(resolveLocale(null)).toBe('ar-SA');
    expect(resolveLocale(undefined)).toBe('ar-SA');
    expect(resolveLocale('fr')).toBe('ar-SA');
    expect(resolveLocale('')).toBe('ar-SA');
  });
});
