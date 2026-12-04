import { describe, expect, it } from 'vitest';
import { websiteAr, websiteEn } from '../i18n/website.i18n';
import { publicBookingFormSchema } from '../schemas/website.schema';

// Website feature tests — every key in ar must exist in en and vice versa
// (a page shipped in one language only is incomplete).
describe('website i18n', () => {
  it('ar and en keys match exactly', () => {
    expect(Object.keys(websiteAr).sort()).toEqual(Object.keys(websiteEn).sort());
    expect(Object.keys(websiteAr).length).toBeGreaterThan(0);
  });
  it('no empty translations', () => {
    for (const [k, v] of Object.entries({ ...websiteAr, ...websiteEn })) {
      expect(v.trim().length, k).toBeGreaterThan(0);
    }
  });
});

describe('publicBookingFormSchema', () => {
  it('accepts datetime-local shape and rejects empty phone', () => {
    const ok = publicBookingFormSchema.safeParse({ branchId: 'b', doctorId: 'd', serviceId: 's', name: 'A', phone: '+966500000001', startsAt: '2026-12-10T10:00' });
    expect(ok.success).toBe(true);
    const bad = publicBookingFormSchema.safeParse({ branchId: 'b', doctorId: 'd', serviceId: 's', name: 'A', phone: '1', startsAt: '2026-12-10T10:00' });
    expect(bad.success).toBe(false);
  });
});
