import { describe, expect, it } from 'vitest';
import { financeAr, financeEn } from '../i18n/finance.i18n';
import { manualIncomeFormSchema, expenseFormSchema, commissionFormSchema } from '../schemas/finance.schema';

// Finance feature tests — every key in ar must exist in en and vice versa
// (a page shipped in one language only is incomplete).
describe('finance i18n', () => {
  it('ar and en keys match exactly', () => {
    expect(Object.keys(financeAr).sort()).toEqual(Object.keys(financeEn).sort());
    expect(Object.keys(financeAr).length).toBeGreaterThan(0);
  });
  it('no empty translations', () => {
    for (const [k, v] of Object.entries({ ...financeAr, ...financeEn })) {
      expect(v.trim().length, k).toBeGreaterThan(0);
    }
  });
});

describe('finance schemas', () => {
  it('rejects non-positive amounts', () => {
    expect(manualIncomeFormSchema.safeParse({ branchId: 'b', category: 'x', amountSar: 0 }).success).toBe(false);
    expect(expenseFormSchema.safeParse({ branchId: 'b', category: 'RENT', amountSar: -5 }).success).toBe(false);
    expect(commissionFormSchema.safeParse({ branchId: 'b', doctorId: 'd', amountSar: 100 }).success).toBe(true);
  });
});
