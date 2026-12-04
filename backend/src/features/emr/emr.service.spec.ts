import { allergyAlert, calcBmi, EmrService, isWasfatyReady, vitalFlags } from './emr.service';

// EMR unit tests — pure helpers + sign-lock, no DB (repo is mocked).
describe('calcBmi', () => {
  it('computes BMI from metric vitals', () => {
    expect(calcBmi(70, 170)).toBe(24.2);
    expect(calcBmi(80, 180)).toBe(24.7);
  });
  it('returns null when weight/height are missing or invalid', () => {
    expect(calcBmi(undefined, 170)).toBeNull();
    expect(calcBmi(70, undefined)).toBeNull();
    expect(calcBmi(0, 170)).toBeNull();
    expect(calcBmi(70, 0)).toBeNull();
  });
});

describe('vitalFlags', () => {
  it('flags out-of-range vitals (Saudi clinic thresholds)', () => {
    expect(vitalFlags({ bpSys: 150, bpDia: 95 })).toEqual(['high_bp']);
    expect(vitalFlags({ bpSys: 120, bpDia: 80 })).toEqual([]);
    expect(vitalFlags({ hr: 45 })).toEqual(['abnormal_hr']);
    expect(vitalFlags({ hr: 110 })).toEqual(['abnormal_hr']);
    expect(vitalFlags({ tempC: 38.5 })).toEqual(['fever']);
    expect(vitalFlags({ spo2: 93 })).toEqual(['low_spo2']);
    expect(vitalFlags({})).toEqual([]);
  });
  it('flags several problems at once, boundary values are clean', () => {
    expect(vitalFlags({ bpSys: 140, bpDia: 90, hr: 100, tempC: 38, spo2: 95 })).toEqual([]);
    expect(vitalFlags({ bpSys: 141, hr: 49, tempC: 38.1, spo2: 94 }).sort()).toEqual(['abnormal_hr', 'fever', 'high_bp', 'low_spo2']);
  });
});

describe('allergyAlert', () => {
  const allergies = [{ allergen: 'Penicillin' }, { allergen: 'Sulfa' }];
  it('alerts when a prescribed drug matches an allergen (case-insensitive)', () => {
    expect(allergyAlert(allergies, [{ generic: 'Amoxicillin', route: 'oral', dose: '500mg', frequency: '3x/day' }])).toEqual(['Penicillin']);
  });
  it('matches on the ingredient field too, and is case-insensitive', () => {
    expect(allergyAlert(allergies, [{ generic: 'Bactrim', ingredient: 'sulfamethoxazole', route: 'oral', dose: '800mg', frequency: '2x/day' }])).toEqual(['Sulfa']);
  });
  it('no match → no alert', () => {
    expect(allergyAlert(allergies, [{ generic: 'Paracetamol', route: 'oral', dose: '500mg', frequency: '3x/day' }])).toEqual([]);
    expect(allergyAlert([], [{ generic: 'Amoxicillin', route: 'oral', dose: '500mg', frequency: '3x/day' }])).toEqual([]);
  });
});

describe('isWasfatyReady', () => {
  it('true only when every item has generic + route + dose + frequency', () => {
    expect(isWasfatyReady([{ generic: 'Amoxicillin', route: 'oral', dose: '500mg', frequency: '3x/day' }])).toBe(true);
    expect(isWasfatyReady([{ generic: 'Amoxicillin', route: '', dose: '500mg', frequency: '3x/day' }])).toBe(false);
    expect(isWasfatyReady([{ generic: 'Amoxicillin', route: 'oral', dose: '500mg', frequency: '' }])).toBe(false);
    expect(isWasfatyReady([])).toBe(false);
  });
});

describe('EmrService — sign locks the visit', () => {
  const repo: any = {
    findVisit: jest.fn(),
    updateVisit: jest.fn(),
    signVisit: jest.fn(),
    createAudit: jest.fn(),
  };
  const svc = new EmrService(repo as never);

  it('update after sign → 422; sign twice → 422', async () => {
    repo.findVisit.mockResolvedValue({ id: 'v1', status: 'SIGNED', branchId: 'b1', patientId: 'p1' });
    await expect(svc.updateVisit('t1', 'v1', { plan: 'x' }, 'dr@x', 'DOCTOR')).rejects.toThrow('signed visit is locked');
    await expect(svc.signVisit('t1', 'v1', 'dr@x', 'DOCTOR')).rejects.toThrow('already signed');
  });

  it('sign on a DRAFT visit works and writes a SIGN audit row', async () => {
    repo.findVisit.mockResolvedValue({ id: 'v2', status: 'DRAFT', branchId: 'b1', patientId: 'p1' });
    repo.signVisit.mockResolvedValue({ id: 'v2', status: 'SIGNED' });
    const signed = await svc.signVisit('t1', 'v2', 'dr@x', 'DOCTOR');
    expect(signed.status).toBe('SIGNED');
    expect(repo.createAudit).toHaveBeenCalledWith(expect.objectContaining({ action: 'SIGN', entity: 'visit', entityId: 'v2' }));
  });

  it('receptionist cannot create or read a patient file (403)', async () => {
    await expect(svc.createVisit('t1', { branchId: 'b1', patientId: 'p1', doctorId: 'd1' }, 'rec@x', 'RECEPTIONIST')).rejects.toThrow('clinical staff only');
    await expect(svc.getPatientFile('t1', 'p1', 'rec@x', 'FINANCE')).rejects.toThrow('clinical staff only');
  });
});

import { BUILT_IN_TEMPLATES } from './emr.service';

// Slice 4b — built-in specialty templates + treatment-plan progress.
describe('BUILT_IN_TEMPLATES', () => {
  it('has one template per specialty, unique ids, each with fields', () => {
    const specialties = BUILT_IN_TEMPLATES.map((t) => t.specialty).sort();
    expect(specialties).toEqual(['DENTAL', 'DERMATOLOGY', 'GENERAL', 'PEDIATRICS', 'PHYSIOTHERAPY']);
    const ids = BUILT_IN_TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of BUILT_IN_TEMPLATES) {
      expect(t.schema.length).toBeGreaterThan(0);
      expect(t.schema.every((f) => f.key && f.label && f.type)).toBe(true);
    }
    const dental = BUILT_IN_TEMPLATES.find((t) => t.specialty === 'DENTAL')!;
    expect(dental.schema.find((f) => f.key === 'tooth')).toBeTruthy();
    expect(dental.schema.find((f) => f.key === 'status')!.options).toContain('caries');
  });
});

describe('EmrService — treatment plan progress', () => {
  const repo: any = {
    findPlan: jest.fn(),
    updatePlan: jest.fn(),
    createAudit: jest.fn(),
  };
  const svc = new EmrService(repo as never);

  it('progress increments sessionsDone and completes the plan at the target', async () => {
    repo.findPlan.mockResolvedValue({ id: 'pl1', tenantId: 't1', branchId: 'b1', patientId: 'p1', sessionsPlanned: 3, sessionsDone: 2, status: 'ACTIVE' });
    repo.updatePlan.mockImplementation(async (_id: string, data: any) => ({ id: 'pl1', ...data }));
    const done = await svc.updatePlanProgress('t1', 'pl1', 1, 'dr@x', 'DOCTOR');
    expect(done.sessionsDone).toBe(3);
    expect(done.status).toBe('COMPLETED');
    expect(repo.createAudit).toHaveBeenCalledWith(expect.objectContaining({ action: 'EDIT', entity: 'plan' }));
  });

  it('progress never exceeds sessionsPlanned; cancelled plan → 422', async () => {
    repo.findPlan.mockResolvedValue({ id: 'pl2', tenantId: 't1', branchId: 'b1', patientId: 'p1', sessionsPlanned: 2, sessionsDone: 2, status: 'ACTIVE' });
    repo.updatePlan.mockImplementation(async (_id: string, data: any) => ({ id: 'pl2', ...data }));
    const capped = await svc.updatePlanProgress('t1', 'pl2', 5, 'dr@x', 'DOCTOR');
    expect(capped.sessionsDone).toBe(2);
    repo.findPlan.mockResolvedValue({ id: 'pl3', tenantId: 't1', branchId: 'b1', patientId: 'p1', sessionsPlanned: 5, sessionsDone: 1, status: 'CANCELLED' });
    await expect(svc.updatePlanProgress('t1', 'pl3', 1, 'dr@x', 'DOCTOR')).rejects.toThrow('cancelled plan');
  });

  it('receptionist cannot create a plan (403)', async () => {
    await expect(svc.createPlan('t1', { branchId: 'b1', patientId: 'p1', doctorId: 'd1', specialty: 'PHYSIOTHERAPY', sessionsPlanned: 6 }, 'rec@x', 'RECEPTIONIST')).rejects.toThrow('clinical staff only');
  });
});
