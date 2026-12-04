import { WebsiteService, pickPublicTenant } from './website.service';

function mockRepo(overrides: Record<string, unknown> = {}) {
  return {
    findTenantBySlugOrDomain: jest.fn(),
    findDoctors: jest.fn(), findDoctor: jest.fn(),
    findServices: jest.fn(), findService: jest.fn(),
    findBranches: jest.fn(), findBranch: jest.fn(),
    findPublishedPage: jest.fn(), listPages: jest.fn(),
    createPage: jest.fn(), findPage: jest.fn(), updatePage: jest.fn(),
    branding: jest.fn(), updateBranding: jest.fn(),
    findAppointmentsForConflict: jest.fn(),
    upsertPatientByPhone: jest.fn(), createAppointment: jest.fn(),
    ...overrides,
  } as any;
}

const TENANT_ROW = { id: 't1', slug: 'demo-dental-riyadh', name: 'عيادة النور', locale: 'ar-SA', brandColor: '#0B5FFF', logoUrl: null, financeEnabled: true, customDomain: 'nour-clinic.com' };

describe('pickPublicTenant', () => {
  it('exposes only public fields — financeEnabled and customDomain never leak', () => {
    const pub = pickPublicTenant(TENANT_ROW);
    expect(pub).toEqual({ id: 't1', slug: 'demo-dental-riyadh', name: 'عيادة النور', locale: 'ar-SA', brandColor: '#0B5FFF', logoUrl: null });
    expect('financeEnabled' in pub).toBe(false);
    expect('customDomain' in pub).toBe(false);
  });
});

describe('resolveTenant', () => {
  it('resolves by slug or custom domain, null for unknown identifiers', async () => {
    const repo = mockRepo();
    repo.findTenantBySlugOrDomain.mockResolvedValueOnce(TENANT_ROW).mockResolvedValueOnce(null);
    const svc = new WebsiteService(repo);
    expect(await svc.resolveTenant('demo-dental-riyadh')).not.toBeNull();
    expect(await svc.resolveTenant('someone-else.com')).toBeNull();
    expect(repo.findTenantBySlugOrDomain).toHaveBeenCalledWith('someone-else.com');
  });
});

describe('public single-item reads — missing row is a 404, never a 200 null', () => {
  it('publicDoctor/publicService/publicBranch/publicPage throw when not found', async () => {
    const repo = mockRepo();
    repo.findDoctor.mockResolvedValue(null);
    repo.findService.mockResolvedValue(null);
    repo.findBranch.mockResolvedValue(null);
    repo.findPublishedPage.mockResolvedValue(null);
    const svc = new WebsiteService(repo);
    await expect(svc.publicDoctor('t1', 'nope')).rejects.toThrow('doctor not found');
    await expect(svc.publicService('t1', 'nope')).rejects.toThrow('service not found');
    await expect(svc.publicBranch('t1', 'nope')).rejects.toThrow('branch not found');
    await expect(svc.publicPage('t1', 'home')).rejects.toThrow('page not found');
  });
});

describe('requestBooking (public, no auth)', () => {
  const input = { branchId: 'b1', doctorId: 'd1', serviceId: 's1', name: 'مريض', phone: '+966500000001', startsAt: '2026-12-10T10:00:00.000Z' };
  function baseRepo() {
    const repo = mockRepo();
    repo.findTenantBySlugOrDomain.mockResolvedValue(TENANT_ROW);
    repo.findService.mockResolvedValue({ id: 's1', durationMin: 30 });
    repo.findDoctor.mockResolvedValue({ id: 'd1' });
    repo.findBranch.mockResolvedValue({ id: 'b1' });
    repo.findAppointmentsForConflict.mockResolvedValue([]);
    repo.upsertPatientByPhone.mockResolvedValue({ id: 'p1' });
    repo.createAppointment.mockResolvedValue({ id: 'a1', status: 'PENDING' });
    return repo;
  }
  it('creates a PENDING appointment with endsAt = startsAt + duration', async () => {
    const repo = baseRepo();
    const svc = new WebsiteService(repo);
    const appt = await svc.requestBooking('demo-dental-riyadh', input);
    expect(appt.status).toBe('PENDING');
    expect(repo.createAppointment).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: 't1', branchId: 'b1', doctorId: 'd1', serviceId: 's1', patientId: 'p1',
      endsAt: new Date('2026-12-10T10:30:00.000Z'),
    }));
    expect(repo.upsertPatientByPhone).toHaveBeenCalledWith('t1', 'b1', 'مريض', '+966500000001');
  });
  it('rejects a conflicting slot', async () => {
    const repo = baseRepo();
    repo.findAppointmentsForConflict.mockResolvedValue([{ startsAt: new Date('2026-12-10T10:00:00.000Z'), endsAt: new Date('2026-12-10T10:30:00.000Z'), status: 'DOCTOR_ACCEPTED' }]);
    const svc = new WebsiteService(repo);
    await expect(svc.requestBooking('demo-dental-riyadh', input)).rejects.toThrow('already booked');
    expect(repo.createAppointment).not.toHaveBeenCalled();
  });
  it('rejects booking for another tenant’s service (tenant isolation)', async () => {
    const repo = baseRepo();
    repo.findService.mockResolvedValue(null);
    const svc = new WebsiteService(repo);
    await expect(svc.requestBooking('demo-dental-riyadh', input)).rejects.toThrow('service not found');
  });
  it('updatePage refuses a page from another tenant', async () => {
    const repo = mockRepo();
    repo.findPage.mockResolvedValue(null);
    const svc = new WebsiteService(repo);
    await expect(svc.updatePage('t1', 'page-x', { published: true })).rejects.toThrow('page not found');
    expect(repo.updatePage).not.toHaveBeenCalled();
  });
});
