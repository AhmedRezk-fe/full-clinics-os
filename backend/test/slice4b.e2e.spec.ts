// Slice 4b END-TO-END test — Specialty Templates + Telehealth:
//   telehealth booking (422 without link, 200 with link, 422 check-in
//   without consent, 200 after consent); built-in templates (5) + custom
//   template create (role gate); visit with templateId + templateData
//   round-trip; growth record in the patient file; treatment plan
//   progress to COMPLETED. Real Nest app, real Prisma, real Postgres.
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
  console.warn('[slice4b-e2e] DATABASE_URL not set — E2E SKIPPED locally. Runs in CI on real Postgres.');
}

function at(dayOffset: number, hour: string): string {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  const [h, m] = hour.split(':');
  d.setHours(Number(h), Number(m), 0, 0);
  return d.toISOString();
}

(hasDb ? describe : describe.skip)('Slice 4b E2E — templates + telehealth', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const run = `e2e4b-${Date.now()}`;
  let tenantA: any;
  let branchA: any;
  let doctorA: any;
  let serviceA: any;
  let patientA: any;
  let ownerToken = '';
  let doctorToken = '';
  let receptionistToken = '';
  let teleApptId = '';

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
      throw new Error(`slice4b-e2e: prisma migrate deploy failed: ${out || e.message}`);
    }

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
    app.setGlobalPrefix('api/v1');
    await app.init();
    prisma = app.get(PrismaService);

    const ai = app.get(AiService);
    ai.httpClient = { chat: async () => ({ intent: 'other', reply_ar: 'أهلاً بيك', confidence: 0.9 }) };

    tenantA = await prisma.tenant.create({ data: { name: `E2E Clinic 4b ${run}`, slug: `e2e4b-a-${run}` } });
    branchA = await prisma.branch.create({ data: { tenantId: tenantA.id, name: 'الرياض — الفرع الرئيسي', city: 'Riyadh' } });
    doctorA = await prisma.doctor.create({ data: { tenantId: tenantA.id, branchId: branchA.id, name: 'د. سارة أحمد', specialty: 'طب أسنان' } });
    serviceA = await prisma.service.create({
      data: { tenantId: tenantA.id, branchId: branchA.id, doctorId: doctorA.id, name: 'استشارة عن بعد', durationMin: 30, priceSar: 200 },
    });
    patientA = await prisma.patient.create({
      data: { tenantId: tenantA.id, branchId: branchA.id, name: 'مريض تجريبي 4b', phone: '+966500000002', marketingConsent: true, mrn: `MRN-${run}`, dateOfBirth: new Date('2020-05-01') },
    });
    await prisma.user.create({ data: { tenantId: tenantA.id, branchId: branchA.id, email: `owner-${run}@e2e.test`, name: 'Owner', role: 'OWNER' } });
    await prisma.user.create({ data: { tenantId: tenantA.id, branchId: branchA.id, email: `doctor-${run}@e2e.test`, name: 'د. سارة أحمد', role: 'DOCTOR', doctorId: doctorA.id } });
    await prisma.user.create({ data: { tenantId: tenantA.id, branchId: branchA.id, email: `receptionist-${run}@e2e.test`, name: 'Receptionist', role: 'RECEPTIONIST' } });

    const login = async (tenantId: string, email: string) => {
      const res = await request(app.getHttpServer()).post('/api/v1/auth/login').send({ tenantId, email }).expect(201);
      return res.body.accessToken as string;
    };
    ownerToken = await login(tenantA.id, `owner-${run}@e2e.test`);
    doctorToken = await login(tenantA.id, `doctor-${run}@e2e.test`);
    receptionistToken = await login(tenantA.id, `receptionist-${run}@e2e.test`);
  });

  afterAll(async () => {
    if (!app || !prisma) return;
    const tid = tenantA?.id;
    if (tid) {
      await prisma.emrAudit.deleteMany({ where: { tenantId: tid } });
      await prisma.prescription.deleteMany({ where: { tenantId: tid } });
      await prisma.attachment.deleteMany({ where: { tenantId: tid } });
      await prisma.visit.deleteMany({ where: { tenantId: tid } });
      await prisma.allergy.deleteMany({ where: { tenantId: tid } });
      await prisma.patientMedication.deleteMany({ where: { tenantId: tid } });
      await prisma.growthRecord.deleteMany({ where: { tenantId: tid } });
      await prisma.treatmentPlan.deleteMany({ where: { tenantId: tid } });
      await prisma.specialtyTemplate.deleteMany({ where: { tenantId: tid } });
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

  // --- 7. Telehealth ---
  it('telehealth: booking without meetingLink → 422; with link → 200 (kind TELEHEALTH stored)', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id, doctorId: doctorA.id, serviceId: serviceA.id, patientId: patientA.id, startsAt: at(1, '11:00'), kind: 'TELEHEALTH' })
      .expect(422);
    const created = await request(app.getHttpServer())
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id, doctorId: doctorA.id, serviceId: serviceA.id, patientId: patientA.id, startsAt: at(1, '11:00'), kind: 'TELEHEALTH', meetingLink: 'https://meet.example.com/abc123' })
      .expect(201);
    expect(created.body.kind).toBe('TELEHEALTH');
    expect(created.body.meetingLink).toBe('https://meet.example.com/abc123');
    teleApptId = created.body.id;
  });

  it('telehealth: check-in without consent → 422; consent → check-in 200', async () => {
    // State machine: PENDING -> DOCTOR_ACCEPTED -> CHECKED_IN.
    await request(app.getHttpServer())
      .post(`/api/v1/bookings/${teleApptId}/accept`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/bookings/${teleApptId}/check-in`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(422);
    const consented = await request(app.getHttpServer())
      .patch(`/api/v1/bookings/${teleApptId}/telehealth-consent`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(consented.body.telehealthConsentAt).toBeTruthy();
    const checkedIn = await request(app.getHttpServer())
      .post(`/api/v1/bookings/${teleApptId}/check-in`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(201);
    expect(checkedIn.body.status).toBe('CHECKED_IN');
  });

  it('telehealth: consent on an IN_PERSON appointment → 422', async () => {
    const inPerson = await request(app.getHttpServer())
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id, doctorId: doctorA.id, serviceId: serviceA.id, patientId: patientA.id, startsAt: at(2, '11:00') })
      .expect(201);
    await request(app.getHttpServer())
      .patch(`/api/v1/bookings/${inPerson.body.id}/telehealth-consent`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(422);
  });

  // --- 8. Templates + growth + plans ---
  it('templates: 5 built-ins listed; custom create works for owner, 403 for receptionist', async () => {
    const list = await request(app.getHttpServer())
      .get('/api/v1/emr/templates')
      .set('Authorization', `Bearer ${doctorToken}`)
      .expect(200);
    expect(list.body.filter((t: any) => t.builtIn)).toHaveLength(5);
    expect(list.body.map((t: any) => t.specialty).sort()).toEqual(['DENTAL', 'DERMATOLOGY', 'GENERAL', 'PEDIATRICS', 'PHYSIOTHERAPY']);
    const dental = await request(app.getHttpServer())
      .get('/api/v1/emr/templates?specialty=DENTAL')
      .set('Authorization', `Bearer ${doctorToken}`)
      .expect(200);
    expect(dental.body).toHaveLength(1);
    expect(dental.body[0].id).toBe('builtin:dental-tooth-chart');
    await request(app.getHttpServer())
      .post('/api/v1/emr/templates')
      .set('Authorization', `Bearer ${receptionistToken}`)
      .send({ name: 'Custom', specialty: 'DENTAL', schema: [{ key: 'x', label: 'X', type: 'text' }] })
      .expect(403);
    const custom = await request(app.getHttpServer())
      .post('/api/v1/emr/templates')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'تقويم خاص', specialty: 'DENTAL', schema: [{ key: 'wire', label: 'السلك', type: 'text' }] })
      .expect(201);
    expect(custom.body.builtIn).toBe(false);
    const list2 = await request(app.getHttpServer())
      .get('/api/v1/emr/templates?specialty=DENTAL')
      .set('Authorization', `Bearer ${doctorToken}`)
      .expect(200);
    expect(list2.body).toHaveLength(2);
  });

  it('visit: dental template + tooth-chart data round-trips; unknown template → 404', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/emr/visits')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ branchId: branchA.id, patientId: patientA.id, doctorId: doctorA.id, templateId: 'builtin:nope', assessment: 'x' })
      .expect(404);
    const visit = await request(app.getHttpServer())
      .post('/api/v1/emr/visits')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({
        branchId: branchA.id, patientId: patientA.id, doctorId: doctorA.id,
        templateId: 'builtin:dental-tooth-chart',
        templateData: { tooth: '16', status: 'caries', note: 'تسوس عميق' },
        assessment: 'تسوس',
      })
      .expect(201);
    expect(visit.body.templateId).toBe('builtin:dental-tooth-chart');
    const got = await request(app.getHttpServer())
      .get(`/api/v1/emr/visits/${visit.body.id}`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .expect(200);
    expect(got.body.templateData).toEqual({ tooth: '16', status: 'caries', note: 'تسوس عميق' });
  });

  it('growth: record added → appears in the patient file (peds)', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/emr/patients/${patientA.id}/growth`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ branchId: branchA.id, weightKg: 12.5, heightCm: 85, headCircCm: 47, vaccine: 'MMR', vaccineDate: new Date().toISOString() })
      .expect(201);
    const file = await request(app.getHttpServer())
      .get(`/api/v1/emr/patients/${patientA.id}/file`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .expect(200);
    expect(file.body.growthRecords).toHaveLength(1);
    expect(file.body.growthRecords[0].weightKg).toBe(12.5);
    expect(file.body.growthRecords[0].vaccine).toBe('MMR');
  });

  it('plan: physio plan created → progress increments → COMPLETED at target', async () => {
    const plan = await request(app.getHttpServer())
      .post('/api/v1/emr/plans')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ branchId: branchA.id, patientId: patientA.id, doctorId: doctorA.id, specialty: 'PHYSIOTHERAPY', diagnosis: 'ألم أسفل الظهر', goals: ['تقوية عضلات الظهر'], sessionsPlanned: 2 })
      .expect(201);
    expect(plan.body.status).toBe('ACTIVE');
    expect(plan.body.sessionsDone).toBe(0);
    const p1 = await request(app.getHttpServer())
      .patch(`/api/v1/emr/plans/${plan.body.id}/progress`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({})
      .expect(200);
    expect(p1.body.sessionsDone).toBe(1);
    expect(p1.body.status).toBe('ACTIVE');
    const p2 = await request(app.getHttpServer())
      .patch(`/api/v1/emr/plans/${plan.body.id}/progress`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ increment: 1 })
      .expect(200);
    expect(p2.body.sessionsDone).toBe(2);
    expect(p2.body.status).toBe('COMPLETED');
    const file = await request(app.getHttpServer())
      .get(`/api/v1/emr/patients/${patientA.id}/file`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .expect(200);
    expect(file.body.treatmentPlans).toHaveLength(1);
    expect(file.body.treatmentPlans[0].status).toBe('COMPLETED');
  });
});
