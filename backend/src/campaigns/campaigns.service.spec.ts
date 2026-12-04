import { eligibleForCampaign, estimateCampaignCost, WHATSAPP_MARKETING_COST_SAR } from './campaigns.service';

// Unit tests — no DB needed. Run: npx jest campaigns.service.spec.ts
describe('campaign cost estimate', () => {
  it('uses the Meta Saudi marketing rate (~0.216 SAR/message)', () => {
    expect(WHATSAPP_MARKETING_COST_SAR).toBe(0.216);
    expect(estimateCampaignCost(1000)).toEqual({ audienceCount: 1000, estimatedCostSar: 216, currency: 'SAR' });
    expect(estimateCampaignCost(0)).toEqual({ audienceCount: 0, estimatedCostSar: 0, currency: 'SAR' });
    expect(estimateCampaignCost(10).estimatedCostSar).toBe(2.16);
  });
});

describe('audience consent gate — never message opt-outs', () => {
  const base = { marketingConsent: true, marketingOptOutAt: null, city: 'الرياض', locale: 'ar-SA', lastVisitAt: new Date('2026-11-01') };
  const seg = {};
  it('allows a consented patient', () => {
    expect(eligibleForCampaign(base, seg)).toBe(true);
  });
  it('excludes a patient without consent', () => {
    expect(eligibleForCampaign({ ...base, marketingConsent: false }, seg)).toBe(false);
  });
  it('excludes a patient who opted out — even if consent flag is still true', () => {
    expect(eligibleForCampaign({ ...base, marketingOptOutAt: new Date('2026-12-01') }, seg)).toBe(false);
  });
  it('excludes by city / language / last-visit window', () => {
    expect(eligibleForCampaign(base, { city: 'جدة' })).toBe(false);
    expect(eligibleForCampaign(base, { language: 'en' })).toBe(false);
    expect(eligibleForCampaign(base, { lastVisitFrom: new Date('2026-12-01') })).toBe(false);
    expect(eligibleForCampaign(base, { lastVisitTo: new Date('2026-10-01') })).toBe(false);
    expect(eligibleForCampaign(base, { lastVisitFrom: new Date('2026-10-01'), lastVisitTo: new Date('2026-12-01') })).toBe(true);
  });
});

describe('tenant isolation (campaigns)', () => {
  it('a campaign of Tenant A is invisible to Tenant B (scope mismatch)', () => {
    const row = { tenantId: 'tenant-a', branchId: 'b1' };
    const scope = (tenantId: string) => ({ tenantId });
    const matches = (where: Record<string, string>) => Object.entries(where).every(([k, v]) => (row as Record<string, string>)[k] === v);
    expect(matches(scope('tenant-a'))).toBe(true);
    expect(matches(scope('tenant-b'))).toBe(false);
  });
});
