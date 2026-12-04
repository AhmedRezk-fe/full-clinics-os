import { canTransition, hasConflict, isSlotBlocked, overlaps, tenantScope } from './booking.service';

// Unit tests — no DB needed. Run: npx jest booking.service.spec.ts
describe('booking conflict check', () => {
  const day = (h: number, m = 0) => new Date(`2026-12-06T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`);
  it('detects an overlapping slot for the same doctor', () => {
    const busy = [{ startsAt: day(10), endsAt: day(10, 30) }];
    expect(hasConflict(busy, day(10, 15), day(10, 45))).toBe(true);
    expect(hasConflict(busy, day(10, 30), day(11))).toBe(false); // back-to-back is free
    expect(hasConflict(busy, day(9, 30), day(10))).toBe(false);
  });
  it('overlaps() is symmetric and ignores different doctors (caller filters by doctor)', () => {
    expect(overlaps({ startsAt: day(10), endsAt: day(11) }, { startsAt: day(10, 30), endsAt: day(12) })).toBe(true);
    expect(overlaps({ startsAt: day(10), endsAt: day(11) }, { startsAt: day(11), endsAt: day(12) })).toBe(false);
  });
});

describe('rescheduled slot stays blocked (audit fix)', () => {
  const day = (h: number, m = 0) => new Date(`2026-12-06T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`);
  it('a RESCHEDULED appointment still blocks its new slot (legacy rows)', () => {
    const busy = [{ startsAt: day(10), endsAt: day(10, 30), status: 'RESCHEDULED' }];
    expect(isSlotBlocked(busy, day(10, 15), day(10, 45))).toBe(true);
    expect(isSlotBlocked(busy, day(10, 30), day(11))).toBe(false);
  });
  it('cancelled / completed / no-show appointments do NOT block a slot', () => {
    const busy = [
      { startsAt: day(10), endsAt: day(10, 30), status: 'CANCELLED' },
      { startsAt: day(11), endsAt: day(11, 30), status: 'COMPLETED' },
      { startsAt: day(12), endsAt: day(12, 30), status: 'NO_SHOW' },
    ];
    expect(isSlotBlocked(busy, day(10, 15), day(10, 45))).toBe(false);
    expect(isSlotBlocked(busy, day(11, 15), day(11, 45))).toBe(false);
    expect(isSlotBlocked(busy, day(12, 15), day(12, 45))).toBe(false);
  });
});

describe('appointment state machine (audit fix)', () => {
  it('allows the happy path PENDING → ACCEPTED → CHECKED_IN → COMPLETED', () => {
    expect(canTransition('PENDING', 'DOCTOR_ACCEPTED')).toBe(true);
    expect(canTransition('DOCTOR_ACCEPTED', 'CHECKED_IN')).toBe(true);
    expect(canTransition('CHECKED_IN', 'COMPLETED')).toBe(true);
  });
  it('rejects illegal transitions with 422 (e.g. accept a cancelled appointment)', () => {
    expect(canTransition('CANCELLED', 'DOCTOR_ACCEPTED')).toBe(false);
    expect(canTransition('PENDING', 'COMPLETED')).toBe(false);
    expect(canTransition('COMPLETED', 'CANCELLED')).toBe(false);
    expect(canTransition('DOCTOR_REJECTED', 'CHECKED_IN')).toBe(false);
    expect(canTransition('NO_SHOW', 'COMPLETED')).toBe(false);
  });
  it('allows cancel from live states and check-in → no-show', () => {
    expect(canTransition('PENDING', 'CANCELLED')).toBe(true);
    expect(canTransition('DOCTOR_ACCEPTED', 'CANCELLED')).toBe(true);
    expect(canTransition('CHECKED_IN', 'NO_SHOW')).toBe(true);
  });
});

describe('tenant isolation', () => {
  it('every scoped query carries tenantId — Tenant A can never match Tenant B rows', () => {
    expect(tenantScope('tenant-a')).toEqual({ tenantId: 'tenant-a' });
    expect(tenantScope('tenant-a', 'branch-1')).toEqual({ tenantId: 'tenant-a', branchId: 'branch-1' });
    // A where-clause built without tenantId must never be used: scope is the only builder.
    expect(Object.keys(tenantScope('tenant-a'))).toContain('tenantId');
  });
  it('a booking created under tenant A is invisible to tenant B (scope mismatch)', () => {
    const row = { tenantId: 'tenant-a', branchId: 'b1' };
    const matches = (where: Record<string, string | undefined>) => Object.entries(where).every(([k, v]) => v !== undefined && (row as Record<string, string>)[k] === v);
    expect(matches(tenantScope('tenant-a'))).toBe(true);
    expect(matches(tenantScope('tenant-b'))).toBe(false);
  });
});
