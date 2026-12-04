import { describe, expect, it } from 'vitest';
import { qaAr, qaEn } from '../i18n/qa.i18n';
import { evaluationUpdateSchema, flagSchema, samplingSchema } from '../schemas/qa.schema';

// QA feature tests — every key in ar must exist in en and vice versa
// (a page shipped in one language only is incomplete).
describe('qa i18n', () => {
  it('ar and en keys match exactly', () => {
    expect(Object.keys(qaAr).sort()).toEqual(Object.keys(qaEn).sort());
    expect(Object.keys(qaAr).length).toBeGreaterThan(0);
  });
  it('no empty translations', () => {
    for (const [k, v] of Object.entries({ ...qaAr, ...qaEn })) {
      expect(v.trim().length, k).toBeGreaterThan(0);
    }
  });
});

describe('qa schemas', () => {
  it('evaluation update: valid answers + status pass; bad status fails', () => {
    expect(evaluationUpdateSchema.safeParse({ status: 'SUBMITTED' }).success).toBe(true);
    expect(evaluationUpdateSchema.safeParse({ status: 'DRAFT' }).success).toBe(false);
    expect(evaluationUpdateSchema.safeParse({ answers: [{ criterionId: 'c1', value: 6 }] }).success).toBe(false);
    expect(evaluationUpdateSchema.safeParse({ answers: [{ criterionId: 'c1', value: 5 }] }).success).toBe(true);
  });
  it('flag: UX category passes; unknown category fails', () => {
    expect(flagSchema.safeParse({ branchId: 'b', category: 'UX', flag: 'x' }).success).toBe(true);
    expect(flagSchema.safeParse({ branchId: 'b', category: 'OTHER', flag: 'x' }).success).toBe(false);
  });
  it('sampling: percent 0-100 only', () => {
    expect(samplingSchema.safeParse({ samplePercent: 10, maxPerDay: 20 }).success).toBe(true);
    expect(samplingSchema.safeParse({ samplePercent: 101, maxPerDay: 20 }).success).toBe(false);
    expect(samplingSchema.safeParse({ samplePercent: 10, maxPerDay: 0 }).success).toBe(false);
  });
});
