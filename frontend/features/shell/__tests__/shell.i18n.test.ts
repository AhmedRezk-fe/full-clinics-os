import { describe, expect, it } from 'vitest';
import { shellAr, shellEn } from '../i18n/shell.i18n';

// Shell feature tests — every key in ar must exist in en and vice versa
// (a page shipped in one language only is incomplete).
describe('shell i18n', () => {
  it('ar and en keys match exactly', () => {
    expect(Object.keys(shellAr).sort()).toEqual(Object.keys(shellEn).sort());
    expect(Object.keys(shellAr).length).toBeGreaterThan(0);
  });
  it('no empty translations', () => {
    for (const [k, v] of Object.entries({ ...shellAr, ...shellEn })) {
      expect(v.trim().length, k).toBeGreaterThan(0);
    }
  });
  it('every nav group + item has a label key', () => {
    const keys = new Set(Object.keys(shellAr));
    expect(keys.has('shell.overview')).toBe(true);
    expect(keys.has('shell.inbox')).toBe(true);
    expect(keys.has('shell.bookings')).toBe(true);
    expect(keys.has('shell.patients')).toBe(true);
    expect(keys.has('shell.billing')).toBe(true);
    expect(keys.has('shell.finance')).toBe(true);
    expect(keys.has('shell.campaigns')).toBe(true);
    expect(keys.has('shell.soon')).toBe(true);
  });
});
