import { splitShares, nextClaimNumber, claimReadyCheck } from './insurance.service';

// Pure insurance math — nphies claim split + readiness gate.
describe('splitShares', () => {
  it('splits 80/20 on a 500 SAR total', () => {
    expect(splitShares(500, 80)).toEqual({ insurerShareSar: 400, patientShareSar: 100 });
  });
  it('100% coverage leaves the patient 0', () => {
    expect(splitShares(300, 100)).toEqual({ insurerShareSar: 300, patientShareSar: 0 });
  });
  it('0% coverage leaves the insurer 0', () => {
    expect(splitShares(300, 0)).toEqual({ insurerShareSar: 0, patientShareSar: 300 });
  });
  it('rounds insurer share to whole SAR (halalas are not split)', () => {
    // 333 * 0.8 = 266.4 → 266 insurer, 67 patient (sums to 333)
    const s = splitShares(333, 80);
    expect(s.insurerShareSar).toBe(266);
    expect(s.insurerShareSar + s.patientShareSar).toBe(333);
  });
  it('rejects out-of-range percent and negative totals', () => {
    expect(() => splitShares(100, 101)).toThrow();
    expect(() => splitShares(100, -1)).toThrow();
    expect(() => splitShares(-50, 80)).toThrow();
  });
});

describe('nextClaimNumber', () => {
  it('starts at CLM-0001 and pads', () => {
    expect(nextClaimNumber(0)).toBe('CLM-0001');
    expect(nextClaimNumber(9)).toBe('CLM-0010');
    expect(nextClaimNumber(123)).toBe('CLM-0124');
  });
});

describe('claimReadyCheck', () => {
  it('ready when total > 0 and diagnosis codes exist', () => {
    expect(claimReadyCheck({ totalSar: 500, diagnosisCodes: ['K02.1'] })).toEqual({ ready: true, missing: [] });
  });
  it('not ready without diagnosis codes (auto-reject at nphies)', () => {
    const r = claimReadyCheck({ totalSar: 500, diagnosisCodes: [] });
    expect(r.ready).toBe(false);
    expect(r.missing).toContain('diagnosisCodes');
  });
  it('not ready with a zero total', () => {
    const r = claimReadyCheck({ totalSar: 0, diagnosisCodes: ['K02.1'] });
    expect(r.ready).toBe(false);
    expect(r.missing).toContain('totalSar');
  });
});
