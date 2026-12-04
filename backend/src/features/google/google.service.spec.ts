import { checkGoogleServiceName, napCompare, reserveReadiness, bookingDeepLink } from './google.service';

// Pure Google helpers — GBP service-name rules + NAP + Reserve readiness.
describe('checkGoogleServiceName', () => {
  it('passes a clean Arabic service name', () => {
    expect(checkGoogleServiceName('كشف أسنان')).toEqual([]);
    expect(checkGoogleServiceName('تنظيف وتلميع الأسنان')).toEqual([]);
  });
  it('rejects emojis, URLs, emails, phones, promotional words and prices', () => {
    expect(checkGoogleServiceName('كشف أسنان 😁')).toEqual(expect.arrayContaining([expect.objectContaining({ rule: 'emoji' })]));
    expect(checkGoogleServiceName('احجز من https://clinic.sa')).toEqual(expect.arrayContaining([expect.objectContaining({ rule: 'url' })]));
    expect(checkGoogleServiceName('تواصل info@clinic.sa')).toEqual(expect.arrayContaining([expect.objectContaining({ rule: 'email' })]));
    expect(checkGoogleServiceName('اتصل 0551234567')).toEqual(expect.arrayContaining([expect.objectContaining({ rule: 'phone' })]));
    expect(checkGoogleServiceName('كشف أسنان بخصم 50%')).toEqual(expect.arrayContaining([expect.objectContaining({ rule: 'promotional' })]));
    expect(checkGoogleServiceName('كشف أسنان مجاني')).toEqual(expect.arrayContaining([expect.objectContaining({ rule: 'promotional' })]));
    expect(checkGoogleServiceName('كشف أسنان 150 ر.س')).toEqual(expect.arrayContaining([expect.objectContaining({ rule: 'price' })]));
  });
  it('rejects all-caps Latin names', () => {
    expect(checkGoogleServiceName('DENTAL CHECK')).toEqual(expect.arrayContaining([expect.objectContaining({ rule: 'all_caps' })]));
    expect(checkGoogleServiceName('Dental Check')).toEqual([]);
  });
  it('rejects names too short to reflect the service', () => {
    expect(checkGoogleServiceName('كش')).toEqual(expect.arrayContaining([expect.objectContaining({ rule: 'too_short' })]));
  });
});

describe('napCompare', () => {
  it('matches identical NAP (case/whitespace-insensitive)', () => {
    const r = napCompare(
      { name: 'عيادة النور', address: 'شارع الملك فهد 12', phone: '0551234567' },
      { name: 'عيادة  النور', address: 'شارع الملك فهد 12', phone: '0551234567' },
    );
    expect(r.every((f) => f.match)).toBe(true);
  });
  it('flags the differing field only', () => {
    const r = napCompare(
      { name: 'عيادة النور', address: 'شارع الملك فهد 12', phone: '0551234567' },
      { name: 'عيادة النور', address: 'شارع الملك فهد 12', phone: '0559999999' },
    );
    expect(r.find((f) => f.field === 'phone')?.match).toBe(false);
    expect(r.find((f) => f.field === 'name')?.match).toBe(true);
    expect(r.find((f) => f.field === 'address')?.match).toBe(true);
  });
  it('missing branch address does not match', () => {
    const r = napCompare(
      { name: 'عيادة النور', address: null, phone: '0551234567' },
      { name: 'عيادة النور', address: 'شارع الملك فهد', phone: '0551234567' },
    );
    expect(r.find((f) => f.field === 'address')?.match).toBe(false);
  });
});

describe('bookingDeepLink', () => {
  it('points at the public clinic booking page with the branch', () => {
    expect(bookingDeepLink('noor-clinic', 'br-1')).toBe('/clinic/noor-clinic/booking?branchId=br-1');
  });
});

describe('reserveReadiness', () => {
  const base = {
    connected: true, napMatch: true,
    services: [{ name: 'كشف أسنان' }, { name: 'تنظيف الأسنان' }],
    servicesWithPrice: 2, slug: 'noor-clinic', branchId: 'br-1',
  };
  it('is not ready while the Actions Center partner step is open', () => {
    const out = reserveReadiness(base);
    expect(out.ready).toBe(false);
    const partner = out.items.find((i) => i.key === 'actions_center');
    expect(partner?.passed).toBe(false);
    expect(partner?.detail).toMatch(/approved scheduling partner/);
  });
  it('flags non-compliant service names and missing prices', () => {
    const out = reserveReadiness({ ...base, services: [{ name: 'كشف أسنان 😁' }], servicesWithPrice: 0 });
    expect(out.items.find((i) => i.key === 'services_compliant')?.passed).toBe(false);
    expect(out.items.find((i) => i.key === 'price_upfront')?.passed).toBe(false);
  });
  it('no-login-wall is always passed by design', () => {
    const out = reserveReadiness(base);
    expect(out.items.find((i) => i.key === 'no_login_wall')?.passed).toBe(true);
  });
  it('booking_page fails without a clinic slug', () => {
    const out = reserveReadiness({ ...base, slug: null });
    expect(out.items.find((i) => i.key === 'booking_page')?.passed).toBe(false);
  });
});
