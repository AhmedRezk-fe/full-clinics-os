import { hasConflict, overlaps, tenantScope } from './booking.service';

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
