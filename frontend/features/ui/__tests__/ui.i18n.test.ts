// Shared UI i18n — R1 redesign: every ui.* key exists in ar + en
// (the 6-locale check in lib/__tests__/i18n.test.ts inherits them once
// they are merged into the shared dictionaries — see PATCHES.md).
import { describe, expect, it } from 'vitest';
import { uiAr, uiEn } from '../i18n/ui.i18n';

describe('ui i18n', () => {
  it('ar + en have the same keys, none missing', () => {
    const ar = Object.keys(uiAr).sort();
    const en = Object.keys(uiEn).sort();
    expect(en).toEqual(ar);
    expect(ar.length).toBeGreaterThan(20);
  });
  it('no empty translations', () => {
    for (const [k, v] of Object.entries({ ...uiAr, ...uiEn })) {
      expect(v.trim().length, k).toBeGreaterThan(0);
    }
  });
});
