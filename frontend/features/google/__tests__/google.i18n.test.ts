import { describe, expect, it } from 'vitest';
import { googleAr, googleEn } from '../i18n/google.i18n';
import { registerConnectionSchema, reviewSchema, reviewReplySchema } from '../schemas/google.schema';

// Google feature tests — every key in ar must exist in en and vice versa
// (a page shipped in one language only is incomplete).
describe('google i18n', () => {
  it('ar and en keys match exactly', () => {
    expect(Object.keys(googleAr).sort()).toEqual(Object.keys(googleEn).sort());
    expect(Object.keys(googleAr).length).toBeGreaterThan(0);
  });
  it('no empty translations', () => {
    for (const [k, v] of Object.entries({ ...googleAr, ...googleEn })) {
      expect(v.trim().length, k).toBeGreaterThan(0);
    }
  });
});

describe('google schemas', () => {
  it('register connection: profile name required, email must be valid', () => {
    expect(registerConnectionSchema.safeParse({ branchId: 'b', profileName: 'عيادة النور' }).success).toBe(true);
    expect(registerConnectionSchema.safeParse({ branchId: 'b', profileName: '' }).success).toBe(false);
    expect(registerConnectionSchema.safeParse({ branchId: 'b', profileName: 'x', accountEmail: 'not-an-email' }).success).toBe(false);
  });
  it('review: rating 1-5 only', () => {
    expect(reviewSchema.safeParse({ branchId: 'b', reviewerName: 'أم سارة', rating: 5 }).success).toBe(true);
    expect(reviewSchema.safeParse({ branchId: 'b', reviewerName: 'أم سارة', rating: 0 }).success).toBe(false);
    expect(reviewSchema.safeParse({ branchId: 'b', reviewerName: 'أم سارة', rating: 6 }).success).toBe(false);
  });
  it('reply: empty reply fails', () => {
    expect(reviewReplySchema.safeParse({ reply: 'شكراً' }).success).toBe(true);
    expect(reviewReplySchema.safeParse({ reply: '' }).success).toBe(false);
  });
});
