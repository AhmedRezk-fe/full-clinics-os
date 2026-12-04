// EMR feature tests: every i18n key exists in ar + en (6-locale check
// inherits them from the shared dictionaries), and the Zod schemas
// reject a bad visit / accept a valid one.
import { describe, expect, it } from 'vitest';
import { emrAr, emrEn } from '../i18n/emr.i18n';
import { visitFormSchema, allergyFormSchema, prescriptionFormSchema, templateFormSchema, planFormSchema, growthFormSchema } from '../schemas/emr.schema';

describe('emr i18n', () => {
  it('ar + en have the same keys, none missing', () => {
    const ar = Object.keys(emrAr).sort();
    const en = Object.keys(emrEn).sort();
    expect(en).toEqual(ar);
    expect(ar.length).toBeGreaterThan(30);
  });
});

describe('emr schemas', () => {
  it('accepts a valid SOAP visit', () => {
    expect(visitFormSchema.safeParse({
      branchId: 'b1', patientId: 'p1', doctorId: 'd1',
      subjective: 'ألم', vitals: { hr: 72, tempC: 36.6 },
    }).success).toBe(true);
  });
  it('rejects an out-of-range heart rate', () => {
    expect(visitFormSchema.safeParse({
      branchId: 'b1', patientId: 'p1', doctorId: 'd1', vitals: { hr: 999 },
    }).success).toBe(false);
  });
  it('allergy form requires an allergen', () => {
    expect(allergyFormSchema.safeParse({ branchId: 'b1', patientId: 'p1', allergen: '' }).success).toBe(false);
    expect(allergyFormSchema.safeParse({ branchId: 'b1', patientId: 'p1', allergen: 'Penicillin', severity: 'SEVERE' }).success).toBe(true);
  });
  it('template form needs at least one field; plan needs sessions >= 0', () => {
    expect(templateFormSchema.safeParse({ name: 'X', specialty: 'DENTAL', schema: [] }).success).toBe(false);
    expect(templateFormSchema.safeParse({ name: 'X', specialty: 'DENTAL', schema: [{ key: 'tooth', label: 'Tooth', type: 'tooth' }] }).success).toBe(true);
    expect(planFormSchema.safeParse({ branchId: 'b1', patientId: 'p1', doctorId: 'd1', specialty: 'PHYSIOTHERAPY', sessionsPlanned: -1 }).success).toBe(false);
    expect(planFormSchema.safeParse({ branchId: 'b1', patientId: 'p1', doctorId: 'd1', specialty: 'PHYSIOTHERAPY', sessionsPlanned: 6 }).success).toBe(true);
    expect(growthFormSchema.safeParse({ branchId: 'b1', patientId: 'p1', weightKg: 12.5, vaccine: 'MMR' }).success).toBe(true);
  });
  it('prescription needs at least one item', () => {
    expect(prescriptionFormSchema.safeParse({ branchId: 'b1', patientId: 'p1', doctorId: 'd1', items: [] }).success).toBe(false);
    expect(prescriptionFormSchema.safeParse({
      branchId: 'b1', patientId: 'p1', doctorId: 'd1',
      items: [{ generic: 'Amoxicillin', route: 'oral', dose: '500mg', frequency: '3x/day' }],
    }).success).toBe(true);
  });
});
