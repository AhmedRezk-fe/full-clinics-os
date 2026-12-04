import { describe, expect, it } from 'vitest';
import { insuranceAr, insuranceEn } from '../i18n/insurance.i18n';
import { coverageSchema, eligibilityConfirmSchema, claimSchema } from '../schemas/insurance.schema';

// Insurance feature tests — every key in ar must exist in en and vice versa
// (a page shipped in one language only is incomplete).
describe('insurance i18n', () => {
  it('ar and en keys match exactly', () => {
    expect(Object.keys(insuranceAr).sort()).toEqual(Object.keys(insuranceEn).sort());
    expect(Object.keys(insuranceAr).length).toBeGreaterThan(0);
  });
  it('no empty translations', () => {
    for (const [k, v] of Object.entries({ ...insuranceAr, ...insuranceEn })) {
      expect(v.trim().length, k).toBeGreaterThan(0);
    }
  });
});

describe('insurance schemas', () => {
  it('coverage: insurer + policy required', () => {
    expect(coverageSchema.safeParse({ branchId: 'b', patientId: 'p', insurerName: 'Bupa', insurerCode: 'BUPA', policyNumber: 'POL-1' }).success).toBe(true);
    expect(coverageSchema.safeParse({ branchId: 'b', patientId: 'p', insurerName: '', insurerCode: 'BUPA', policyNumber: 'POL-1' }).success).toBe(false);
  });
  it('claim: coverage percent 0-100 only', () => {
    const base = { branchId: 'b', patientId: 'p', insurerName: 'Bupa', insurerCode: 'BUPA', coveragePct: 80 };
    expect(claimSchema.safeParse(base).success).toBe(true);
    expect(claimSchema.safeParse({ ...base, coveragePct: 101 }).success).toBe(false);
    expect(claimSchema.safeParse({ ...base, coveragePct: -1 }).success).toBe(false);
  });
  it('eligibility confirm: status enum only', () => {
    expect(eligibilityConfirmSchema.safeParse({ status: 'ELIGIBLE' }).success).toBe(true);
    expect(eligibilityConfirmSchema.safeParse({ status: 'PENDING' }).success).toBe(false);
  });
});
