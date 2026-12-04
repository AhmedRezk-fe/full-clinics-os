import { AiService } from './ai.service';

// Unit tests — no DB, no HTTP. The AI client and the booking service are
// fakes; this proves the BACKEND wiring contract: intent in → tenant-scoped
// lookup → BookingService executes → result out. The live round-trip
// (Backend → real AI service) is tested separately with uvicorn.
describe('AI wiring (Frontend → Backend → AI → execute)', () => {
  const fakePrisma: any = {
    doctor: {
      findMany: async () => [{ name: 'د. سارة أحمد' }],
      findFirst: async (args: any) => (args.where.name === 'د. سارة أحمد' ? { id: 'doc-1' } : null),
    },
    service: {
      findMany: async () => [{ name: 'كشف عام' }],
      findFirst: async (args: any) => (args.where.name === 'كشف عام' ? { id: 'srv-1' } : null),
    },
    patient: {
      findFirst: async (args: any) => (args.where.id === 'pat-1' && args.where.tenantId === 't1' ? { id: 'pat-1' } : null),
    },
  };
  const created: any[] = [];
  const fakeBookings: any = { create: async (_t: string, input: any) => { const appt = { id: 'appt-1', ...input }; created.push(appt); return appt; } };

  it('executes a complete booking intent in the caller tenant', async () => {
    const svc = new AiService(fakePrisma, fakeBookings);
    svc.httpClient = { chat: async () => ({ intent: 'book', doctor: 'د. سارة أحمد', service: 'كشف عام', date: '2026-12-10', time: '10:00', confidence: 0.9 }) };
    const res = await svc.chat('t1', { message: 'احجز مع د. سارة أحمد كشف عام بكرة الساعة 10', patientId: 'pat-1', branchId: 'b1', channel: 'WHATSAPP' });
    expect(res.executed).toBe(true);
    expect((res as any).appointment.doctorId).toBe('doc-1');
    expect((res as any).appointment.sourceChannel).toBe('WHATSAPP');
    expect(created).toHaveLength(1);
  });

  it('does NOT execute when the intent is incomplete (no patient/branch)', async () => {
    const svc = new AiService(fakePrisma, fakeBookings);
    svc.httpClient = { chat: async () => ({ intent: 'book', doctor: 'د. سارة أحمد', service: 'كشف عام', date: '2026-12-10', time: '10:00', confidence: 0.9 }) };
    const res = await svc.chat('t1', { message: 'احجز كشف عام' });
    expect(res.executed).toBe(false);
  });

  it('does NOT execute when the doctor belongs to another tenant (lookup miss)', async () => {
    const svc = new AiService(fakePrisma, fakeBookings);
    svc.httpClient = { chat: async () => ({ intent: 'book', doctor: 'د. غريب', service: 'كشف عام', date: '2026-12-10', time: '10:00', confidence: 0.9 }) };
    const before = created.length;
    const res = await svc.chat('t1', { message: 'احجز مع د. غريب', patientId: 'pat-1', branchId: 'b1' });
    expect(res.executed).toBe(false);
    expect(created.length).toBe(before);
  });

  it('passes a non-booking intent through without executing anything', async () => {
    const svc = new AiService(fakePrisma, fakeBookings);
    svc.httpClient = { chat: async () => ({ intent: 'other', reply_ar: 'أهلاً بيك' }) };
    const res = await svc.chat('t1', { message: 'كم سعر الكشف؟' });
    expect(res.executed).toBe(false);
    expect((res as any).intent.intent).toBe('other');
  });

  it('rejects an empty message', async () => {
    const svc = new AiService(fakePrisma, fakeBookings);
    await expect(svc.chat('t1', { message: '   ' })).rejects.toThrow('message is required');
  });
});
