// Slice 4a END-TO-END test — EMR core (Clinical Depth):
//   visit draft → allergy → prescription with interacting drug (alert)
//   → sign → edit after sign 422; tenant isolation; role gate (doctor-only
//   files); Doctor Day View; per-service deposit in booking responses;
//   recurring series (+409 atomicity); EMR audit trail; AI regression.
// Real Nest app, real Prisma, real Postgres, real HTTP via supertest.
//
// DUAL TEST (Section 5 of the Full-Test Protocol): same command locally
// and in CI (`npm test`). Locally it SKIPS when DATABASE_URL is unset.
// The ONLY fake here is the AI service's HTTP client (same intent
// contract as the real AI service; the real AI is tested separately).
import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { execSync } from 'child_process';
import * as path from 'path';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { AiService } from '../src/ai/ai.service';

jest.setTimeout(90000);

const hasDb = !!process.env.DATABASE_URL;
if (!hasDb) {
  // eslint-disable-next-line no-console
  console.warn('[slice4a-e2e] DATABASE_URL not set — E2E SKIPPED locally. Runs in CI on real Postgres.');
}

function at(dayOffset: number, hour: string): string {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  const [h, m] = hour.split(':');
  d.setHours(Number(h), Number(m), 0, 0);
  return d.toISOString();
}
function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

(hasDb ? describe : describe.skip)('Slice 4a E2E — EMR core: visit → allergy → prescription → sign; day view; deposit; series; audit (+ AI)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const run = `e2e4a-${Date.now()}`;
  let tenantA: any;
  let tenantB: any;
  let branchA: any;
  let branchB: any;
  let doctorA: any;
  let doctorB: any;
  let serviceA: any;
  let patientA: any;
  let ownerToken = '';
  let doctorToken = '';
  let receptionistToken = '';
  let ownerBToken = '';
  let doctorBToken = '';
  let visitId = '';
  let seriesId = '';
  let todayApptId = '';

  beforeAll(async () => {
    try {
      const fs = require('fs');
      const enginesDir = path.join(process.env.HOME ?? '', '.cache', 'prisma-engines');
      const engineEnv: Record<string, string> = {};
      const schemaEngine = path.join(enginesDir, 'schema-engine');
      if (fs.existsSync(schemaEngine)) engineEnv.PRISMA_SCHEMA_ENGINE_BINARY = schemaEngine;
      const queryLib = path.join(enginesDir, 'libquery_engine-debian-openssl-3.0.x.so.node');
      const queryLibAlt = path.join(enginesDir, 'libquery-engine.so.node');
      if (fs.existsSync(queryLib)) engineEnv.PRISMA_QUERY_ENGINE_LIBRARY = queryLib;
      else if (fs.existsSync(queryLibAlt)) engineEnv.PRISMA_QUERY_ENGINE_LIBRARY = queryLibAlt;
      const queryEngine = path.join(enginesDir, 'query-engine');
      if (fs.existsSync(queryEngine)) engineEnv.PRISMA_QUERY_ENGINE_BINARY = queryEngine;
      execSync('npx prisma migrate deploy', {
        cwd: path.resolve(__dirname, '..'),
        env: { ...process.env, ...engineEnv },
        timeout: 180000,
        stdio: 'pipe',
      });
    } catch (e: any) {
      const out = (e.stdout?.toString() ?? '') + (e.stderr?.toString() ?? '');
      throw new Error(`slice4a-e2e: prisma migrate deploy failed: ${out || e.message}`);
    }

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
    app.setGlobalPrefix('api/v1');
    await app.init();
    prisma = app.get(PrismaService);

    // Fake AI HTTP client — same intent contract as the real AI service.
    const ai = app.get(AiService);
    ai.httpClient = {
      chat: async (payload: any) => {
        const msg: string = payload.message ?? '';
        if (/سارة/i.test(msg)) {
          return {
            intent: 'book',
            doctor: 'د. سارة أحمد',
            service: 'كشف عام',
            date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
            time: '10:00',
            confidence: 0.9,
          };
        }
        return { intent: 'other', reply_ar: 'أهلاً بيك', confidence: 0.9 };
      },
    };

    tenantA = await prisma.tenant.create({ data: { name: `E2E Clinic A ${run}`, slug: `e2e4a-a-${run}` } });
    tenantB = await prisma.tenant.create({ data: { name: `E2E Clinic B ${run}`, slug: `e2e4a-b-${run}` } });
    branchA = await prisma.branch.create({ data: { tenantId: tenantA.id, name: 'الرياض — الفرع الرئيسي', city: 'Riyadh' } });
    branchB = await prisma.branch.create({ data: { tenantId: tenantB.id, name: 'جدة — الفرع الرئيسي', city: 'Jeddah' } });
    doctorA = await prisma.doctor.create({ data: { tenantId: tenantA.id, branchId: branchA.id, name: 'د. سارة أحمد', specialty: 'طب أسنان' } });
    doctorB = await prisma.doctor.create({ data: { tenantId: tenantB.id, branchId: branchB.id, name: 'د. غريب', specialty: 'جلدية' } });
    // Price 500 + depositPct 20 → depositDueSar must be 100.
    serviceA = await prisma.service.create({
      data: { tenantId: tenantA.id, branchId: branchA.id, doctorId: doctorA.id, name: 'كشف عام', durationMin: 30, priceSar: 500, depositRequired: true, depositPct: 20, cancellationPolicy: 'إلغاء قبل 24 ساعة' },
    });
    patientA = await prisma.patient.create({
      data: { tenantId: tenantA.id, branchId: branchA.id, name: 'مريض تجريبي', phone: '+966500000001', marketingConsent: true, mrn: `MRN-${run}`, nationalId: '1012345678' },
    });
    await prisma.user.create({ data: { tenantId: tenantA.id, branchId: branchA.id, email: `owner-${run}@e2e.test`, name: 'Owner', role: 'OWNER' } });
    await prisma.user.create({ data: { tenantId: tenantA.id, branchId: branchA.id, email: `doctor-${run}@e2e.test`, name: 'د. سارة أحمد', role: 'DOCTOR', doctorId: doctorA.id } });
    await prisma.user.create({ data: { tenantId: tenantA.id, branchId: branchA.id, email: `receptionist-${run}@e2e.test`, name: 'Receptionist', role: 'RECEPTIONIST' } });
    await prisma.user.create({ data: { tenantId: tenantB.id, branchId: branchB.id, email: `owner-b-${run}@e2e.test`, name: 'Owner B', role: 'OWNER' } });
    await prisma.user.create({ data: { tenantId: tenantB.id, branchId: branchB.id, email: `doctor-b-${run}@e2e.test`, name: 'د. غريب', role: 'DOCTOR', doctorId: doctorB.id } });

    const login = async (tenantId: string, email: string) => {
      const res = await request(app.getHttpServer()).post('/api/v1/auth/login').send({ tenantId, email }).expect(201);
      return res.body.accessToken as string;
    };
    ownerToken = await login(tenantA.id, `owner-${run}@e2e.test`);
    doctorToken = await login(tenantA.id, `doctor-${run}@e2e.test`);
    receptionistToken = await login(tenantA.id, `receptionist-${run}@e2e.test`);
    ownerBToken = await login(tenantB.id, `owner-b-${run}@e2e.test`);
    doctorBToken = await login(tenantB.id, `doctor-b-${run}@e2e.test`);
  });

  afterAll(async () => {
    if (!app || !prisma) return;
    for (const tid of [tenantA?.id, tenantB?.id]) {
      if (!tid) continue;
      await prisma.emrAudit.deleteMany({ where: { tenantId: tid } });
      await prisma.prescription.deleteMany({ where: { tenantId: tid } });
      await prisma.attachment.deleteMany({ where: { tenantId: tid } });
      await prisma.visit.deleteMany({ where: { tenantId: tid } });
      await prisma.allergy.deleteMany({ where: { tenantId: tid } });
      await prisma.patientMedication.deleteMany({ where: { tenantId: tid } });
      await prisma.doctorCommission.deleteMany({ where: { tenantId: tid } });
      await prisma.expense.deleteMany({ where: { tenantId: tid } });
      await prisma.incomeEntry.deleteMany({ where: { tenantId: tid } });
      await prisma.page.deleteMany({ where: { tenantId: tid } });
      await prisma.appointmentReminder.deleteMany({ where: { tenantId: tid } });
      await prisma.campaignEvent.deleteMany({ where: { tenantId: tid } });
      await prisma.campaign.deleteMany({ where: { tenantId: tid } });
      await prisma.refund.deleteMany({ where: { tenantId: tid } });
      await prisma.payment.deleteMany({ where: { tenantId: tid } });
      await prisma.invoiceLine.deleteMany({ where: { tenantId: tid } });
      await prisma.invoice.deleteMany({ where: { tenantId: tid } });
      await prisma.appointmentHistory.deleteMany({ where: { tenantId: tid } });
      await prisma.waitlistEntry.deleteMany({ where: { tenantId: tid } });
      await prisma.appointment.deleteMany({ where: { tenantId: tid } });
      await prisma.appointmentSeries.deleteMany({ where: { tenantId: tid } });
      await prisma.message.deleteMany({ where: { tenantId: tid } });
      await prisma.conversation.deleteMany({ where: { tenantId: tid } });
      await prisma.patient.deleteMany({ where: { tenantId: tid } });
      await prisma.service.deleteMany({ where: { tenantId: tid } });
      await prisma.doctor.deleteMany({ where: { tenantId: tid } });
      await prisma.user.deleteMany({ where: { tenantId: tid } });
      await prisma.branch.deleteMany({ where: { tenantId: tid } });
      await prisma.tenant.delete({ where: { id: tid } });
    }
    await app.close();
  });

  // --- 1. Visit lifecycle: draft → allergy → prescription (alert) → sign → edit 422 ---
  it('visit: doctor creates DRAFT visit with SOAP + vitals', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/emr/visits')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({
        branchId: branchA.id, patientId: patientA.id, doctorId: doctorA.id,
        subjective: 'ألم في الضرس العلوي', objective: 'تسوس واضح', assessment: 'تسوس عميق', plan: 'حشو',
        vitals: { bpSys: 120, bpDia: 80, hr: 72, tempC: 36.6, spo2: 98, weightKg: 70, heightCm: 170 },
        diagnoses: [{ icd10: 'K02.9', label: 'تسوس الأسنان' }],
      })
      .expect(201);
    expect(res.body.status).toBe('DRAFT');
    visitId = res.body.id;
  });

  it('allergy: add Penicillin allergy; prescription with Amoxicillin returns the alert + Wasfaty-ready', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/emr/patients/${patientA.id}/allergies`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ branchId: branchA.id, patientId: patientA.id, allergen: 'Penicillin', severity: 'SEVERE', reaction: 'طفح جلدي' })
      .expect(201);
    const rx = await request(app.getHttpServer())
      .post('/api/v1/emr/prescriptions')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({
        branchId: branchA.id, patientId: patientA.id, doctorId: doctorA.id, visitId,
        items: [{ generic: 'Amoxicillin', route: 'oral', dose: '500mg', frequency: '3x/day', durationDays: 7, quantity: 21 }],
      })
      .expect(201);
    expect(rx.body.allergyAlert).toEqual(['Penicillin']);
    expect(rx.body.prescription.wasfatyReady).toBe(true);
    expect(rx.body.prescription.code).toMatch(/^RX-[A-Z0-9]{6}$/);
  });

  it('sign: sign locks the visit; edit after sign → 422', async () => {
    const signed = await request(app.getHttpServer())
      .post(`/api/v1/emr/visits/${visitId}/sign`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .expect(201);
    expect(signed.body.status).toBe('SIGNED');
    expect(signed.body.signedBy).toBe(`doctor-${run}@e2e.test`);
    await request(app.getHttpServer())
      .patch(`/api/v1/emr/visits/${visitId}`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ plan: 'تغيير بعد التوقيع' })
      .expect(422);
  });

  it('patient file: timeline has visit + allergy + prescription; MRN present', async () => {
    const file = await request(app.getHttpServer())
      .get(`/api/v1/emr/patients/${patientA.id}/file`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .expect(200);
    expect(file.body.patient.mrn).toBe(`MRN-${run}`);
    expect(file.body.visits).toHaveLength(1);
    expect(file.body.visits[0].status).toBe('SIGNED');
    expect(file.body.allergies.map((a: any) => a.allergen)).toEqual(['Penicillin']);
    expect(file.body.prescriptions).toHaveLength(1);
  });

  // --- 2. Tenant isolation ---
  it('isolation: tenant B owner gets 404 on tenant A file; tenant B doctor day-view on tenant A doctor → 403', async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/emr/patients/${patientA.id}/file`)
      .set('Authorization', `Bearer ${ownerBToken}`)
      .expect(404);
    await request(app.getHttpServer())
      .get(`/api/v1/emr/day-view?doctorId=${doctorA.id}&date=${todayStr()}`)
      .set('Authorization', `Bearer ${doctorBToken}`)
      .expect(403);
  });

  // --- 3. Role gate: receptionist 403, doctor 200 ---
  it('role gate: receptionist cannot read the patient file (403); doctor can (200)', async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/emr/patients/${patientA.id}/file`)
      .set('Authorization', `Bearer ${receptionistToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .get(`/api/v1/emr/patients/${patientA.id}/file`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .expect(200);
  });

  // --- 4. Doctor Day View ---
  it('day view: today appointment appears with patient summary; tomorrow appointment absent', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id, doctorId: doctorA.id, serviceId: serviceA.id, patientId: patientA.id, startsAt: at(0, '15:00') })
      .expect(201);
    todayApptId = created.body.id;
    await request(app.getHttpServer())
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id, doctorId: doctorA.id, serviceId: serviceA.id, patientId: patientA.id, startsAt: at(1, '15:00') })
      .expect(201);
    const day = await request(app.getHttpServer())
      .get(`/api/v1/emr/day-view?doctorId=${doctorA.id}&date=${todayStr()}`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .expect(200);
    const ids = day.body.map((r: any) => r.appointmentId);
    expect(ids).toContain(todayApptId);
    expect(day.body.find((r: any) => r.appointmentId === todayApptId).patient.allergiesCount).toBe(1);
    expect(day.body.find((r: any) => r.appointmentId === todayApptId).patient.mrn).toBe(`MRN-${run}`);
  });

  // --- 5. Deposit in booking responses ---
  it('deposit: service 500 SAR + 20% → booking response depositDueSar 100', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id, doctorId: doctorA.id, serviceId: serviceA.id, patientId: patientA.id, startsAt: at(1, '12:00') })
      .expect(201);
    expect(res.body.depositDueSar).toBe(100);
  });

  it('deposit rules: receptionist cannot set them (403); owner can', async () => {
    await request(app.getHttpServer())
      .patch(`/api/v1/bookings/services/${serviceA.id}`)
      .set('Authorization', `Bearer ${receptionistToken}`)
      .send({ depositRequired: true, depositPct: 30 })
      .expect(403);
    const updated = await request(app.getHttpServer())
      .patch(`/api/v1/bookings/services/${serviceA.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ depositRequired: true, depositPct: 20, cancellationPolicy: 'إلغاء قبل 24 ساعة' })
      .expect(200);
    expect(updated.body.depositPct).toBe(20);
  });

  // --- 6. Recurring series ---
  it('series: weekly ×3 → 3 appointments; conflicting occurrence → 409 and nothing created', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/v1/bookings/series')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id, patientId: patientA.id, doctorId: doctorA.id, serviceId: serviceA.id, frequency: 'WEEKLY', occurrences: 3, startDate: at(2, '10:00') })
      .expect(201);
    seriesId = created.body.id;
    expect(created.body.appointments).toHaveLength(3);
    expect(created.body.appointments[0].seriesOccurrence).toBe(1);
    const before = await prisma.appointment.count({ where: { tenantId: tenantA.id } });
    // Occurrence 2 of a new series would land on the same slot as the first series' occurrence 2.
    await request(app.getHttpServer())
      .post('/api/v1/bookings/series')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id, patientId: patientA.id, doctorId: doctorA.id, serviceId: serviceA.id, frequency: 'WEEKLY', occurrences: 3, startDate: at(9, '10:00') })
      .expect(409);
    expect(await prisma.appointment.count({ where: { tenantId: tenantA.id } })).toBe(before);
    const got = await request(app.getHttpServer())
      .get(`/api/v1/bookings/series/${seriesId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(got.body.appointments).toHaveLength(3);
  });

  // --- 9. EMR audit trail ---
  it('audit: OPEN/CREATE/SIGN rows exist for the patient; list restricted to OWNER/ADMIN', async () => {
    const rows = await request(app.getHttpServer())
      .get(`/api/v1/emr/audit?patientId=${patientA.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    const actions = rows.body.map((r: any) => r.action);
    expect(actions).toContain('OPEN');
    expect(actions).toContain('CREATE');
    expect(actions).toContain('SIGN');
    await request(app.getHttpServer())
      .get(`/api/v1/emr/audit?patientId=${patientA.id}`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .expect(403);
  });

  // --- 10. AI round-trip regression (Slice 3 cases still pass) ---
  it('AI chat (Arabic): booking intent → executed appointment in tenant A', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/ai/chat')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ message: 'احجز مع د. سارة أحمد كشف عام بكرة الساعة 10', patientId: patientA.id, branchId: branchA.id, channel: 'WHATSAPP' })
      .expect(201);
    expect(res.body.executed).toBe(true);
    expect(res.body.appointment.doctorId).toBe(doctorA.id);
  });
});
