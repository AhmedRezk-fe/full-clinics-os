// Slice 5 END-TO-END test — QA + Insurance (nphies depth) + Google
// (Business Profile sync + Reserve with Google readiness):
//   QA: default form (6 criteria, 1 critical), AI-Judge suggestion
//   (greeting/booking/closing/dialect + unanswered flag), draft → submit
//   scoring (94.4 pass; critical fail → 0 auto-failed), cannot evaluate
//   your own conversation, dispute → resolve, void, dashboard aggregates,
//   sampling + review inbox, flags. Insurance: coverage → eligibility
//   PENDING + NOT_CONNECTED → manual confirm, prior auth lifecycle,
//   claim from invoice (80/20 split, CLM-0001) → ready → submit (queued,
//   NOT_CONNECTED) → adjudicate, readiness gate without diagnosis codes.
//   Google: connect PENDING_CONFIG, manual connection + NAP sync run
//   (MATCH → MISMATCH), reviews + reply draft, Reserve readiness
//   checklist (actions_center false — never claims live Reserve).
//   Tenant isolation + AI wiring regression.
// Real Nest app, real Prisma, real Postgres. DUAL TEST (Section 5):
// same command locally and in CI (`npm test`). Locally it SKIPS when
// DATABASE_URL is unset. The ONLY fake is the AI service's HTTP client.
import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { execSync } from 'child_process';
import * as path from 'path';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { AiService } from '../src/ai/ai.service';

jest.setTimeout(120000);

const hasDb = !!process.env.DATABASE_URL;
if (!hasDb) {
  // eslint-disable-next-line no-console
  console.warn('[slice5-e2e] DATABASE_URL not set — E2E SKIPPED locally. Runs in CI on real Postgres.');
}

(hasDb ? describe : describe.skip)('Slice 5 E2E — QA + nphies + Google', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const run = `e2e5-${Date.now()}`;
  let tenantA: any;
  let branchA: any;
  let doctorA: any;
  let serviceA: any;
  let serviceBad: any;
  let patientA: any;
  let ownerUser: any;
  let receptionistUser: any;
  let ownerToken = '';
  let receptionistToken = '';
  let financeToken = '';
  let tenantB: any;
  let ownerBToken = '';
  let convGood: any;
  let convBad: any;
  let convFresh: any;
  let invoice1: any;
  let invoice2: any;
  let formCriteria: Record<string, string> = {};
  let eval1Id = '';
  let eval2Id = '';
  let claim1Id = '';
  let connectionId = '';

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
      throw new Error(`slice5-e2e: prisma migrate deploy failed: ${out || e.message}`);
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

    tenantA = await prisma.tenant.create({ data: { name: `E2E Clinic 5 ${run}`, slug: `e2e5-a-${run}` } });
    branchA = await prisma.branch.create({
      data: { tenantId: tenantA.id, name: 'عيادة النور', city: 'Riyadh', address: 'شارع الملك فهد 12', phone: '0551234567' },
    });
    doctorA = await prisma.doctor.create({ data: { tenantId: tenantA.id, branchId: branchA.id, name: 'د. سارة أحمد', specialty: 'طب أسنان' } });
    serviceA = await prisma.service.create({
      data: { tenantId: tenantA.id, branchId: branchA.id, doctorId: doctorA.id, name: 'كشف أسنان', durationMin: 30, priceSar: 500 },
    });
    // Deliberately non-compliant Google service name (emoji + promo) + no price.
    serviceBad = await prisma.service.create({
      data: { tenantId: tenantA.id, branchId: branchA.id, doctorId: doctorA.id, name: 'كشف أسنان 😁 بخصم', durationMin: 30, priceSar: 0 },
    });
    patientA = await prisma.patient.create({
      data: { tenantId: tenantA.id, branchId: branchA.id, name: 'مريض تجريبي 5', phone: '+966500000005', marketingConsent: true, mrn: `MRN-${run}`, dateOfBirth: new Date('1990-01-01') },
    });
    ownerUser = await prisma.user.create({ data: { tenantId: tenantA.id, branchId: branchA.id, email: `owner-${run}@e2e.test`, name: 'Owner', role: 'OWNER' } });
    receptionistUser = await prisma.user.create({ data: { tenantId: tenantA.id, branchId: branchA.id, email: `receptionist-${run}@e2e.test`, name: 'Receptionist', role: 'RECEPTIONIST' } });
    await prisma.user.create({ data: { tenantId: tenantA.id, branchId: branchA.id, email: `finance-${run}@e2e.test`, name: 'Finance', role: 'FINANCE' } });

    const login = async (tenantId: string, email: string) => {
      const res = await request(app.getHttpServer()).post('/api/v1/auth/login').send({ tenantId, email }).expect(201);
      return res.body.accessToken as string;
    };
    ownerToken = await login(tenantA.id, `owner-${run}@e2e.test`);
    receptionistToken = await login(tenantA.id, `receptionist-${run}@e2e.test`);
    financeToken = await login(tenantA.id, `finance-${run}@e2e.test`);

    // Tenant B (isolation).
    tenantB = await prisma.tenant.create({ data: { name: `E2E Clinic 5B ${run}`, slug: `e2e5-b-${run}` } });
    await prisma.branch.create({ data: { tenantId: tenantB.id, name: 'فرع ب', city: 'Jeddah' } });
    await prisma.user.create({ data: { tenantId: tenantB.id, email: `owner-${run}@e2e.test`, name: 'Owner B', role: 'OWNER' } });
    ownerBToken = await login(tenantB.id, `owner-${run}@e2e.test`);

    // Conversations handled by the receptionist (owner may evaluate them).
    convGood = await prisma.conversation.create({
      data: { tenantId: tenantA.id, branchId: branchA.id, patientId: patientA.id, channel: 'WHATSAPP', assignedToUserId: receptionistUser.id, status: 'OPEN', lastMessageAt: new Date() },
    });
    await prisma.message.createMany({
      data: [
        { tenantId: tenantA.id, conversationId: convGood.id, sender: 'PATIENT', body: 'عايز أحجز أسنان بكرة' },
        { tenantId: tenantA.id, conversationId: convGood.id, sender: 'AI', body: 'أهلاً بيك، تحت أمرك — اختار الوقت المناسب' },
        { tenantId: tenantA.id, conversationId: convGood.id, sender: 'PATIENT', body: 'الساعة 10' },
        { tenantId: tenantA.id, conversationId: convGood.id, sender: 'AI', body: 'تم الحجز الساعة 10، شكراً ليك', cardType: 'calendar' },
      ],
    });
    convBad = await prisma.conversation.create({
      data: { tenantId: tenantA.id, branchId: branchA.id, patientId: patientA.id, channel: 'WHATSAPP', assignedToUserId: receptionistUser.id, status: 'OPEN', lastMessageAt: new Date() },
    });
    await prisma.message.createMany({
      data: [
        { tenantId: tenantA.id, conversationId: convBad.id, sender: 'PATIENT', body: 'عايز أحجز' },
        { tenantId: tenantA.id, conversationId: convBad.id, sender: 'AI', body: 'أهلاً، إيه الخدمة؟' },
        { tenantId: tenantA.id, conversationId: convBad.id, sender: 'PATIENT', body: 'كشف أسنان' },
      ],
    });
    convFresh = await prisma.conversation.create({
      data: { tenantId: tenantA.id, branchId: branchA.id, patientId: patientA.id, channel: 'WEBSITE', assignedToUserId: receptionistUser.id, status: 'OPEN', lastMessageAt: new Date() },
    });
    await prisma.message.create({
      data: { tenantId: tenantA.id, conversationId: convFresh.id, sender: 'PATIENT', body: 'فين عنوان العيادة؟' },
    });

    // Invoices (totals come from the invoice, never typed by hand).
    invoice1 = await prisma.invoice.create({
      data: { tenantId: tenantA.id, branchId: branchA.id, patientId: patientA.id, number: `INV-5A-${run}`, subtotalSar: 435, vatSar: 65, totalSar: 500, status: 'ISSUED', sellerName: 'عيادة النور' },
    });
    invoice2 = await prisma.invoice.create({
      data: { tenantId: tenantA.id, branchId: branchA.id, patientId: patientA.id, number: `INV-5B-${run}`, subtotalSar: 435, vatSar: 65, totalSar: 500, status: 'ISSUED', sellerName: 'عيادة النور' },
    });
  });

  afterAll(async () => {
    if (!app || !prisma) return;
    for (const tid of [tenantA?.id, tenantB?.id].filter(Boolean)) {
      await prisma.qaAnswer.deleteMany({ where: { evaluation: { tenantId: tid } } }).catch(() => undefined);
      await prisma.qaEvaluation.deleteMany({ where: { tenantId: tid } });
      await prisma.qaCriterion.deleteMany({ where: { form: { tenantId: tid } } }).catch(() => undefined);
      await prisma.qaForm.deleteMany({ where: { tenantId: tid } });
      await prisma.qaFlag.deleteMany({ where: { tenantId: tid } });
      await prisma.qaSamplingRule.deleteMany({ where: { tenantId: tid } });
      await prisma.insuranceClaim.deleteMany({ where: { tenantId: tid } });
      await prisma.priorAuthorization.deleteMany({ where: { tenantId: tid } });
      await prisma.eligibilityCheck.deleteMany({ where: { tenantId: tid } });
      await prisma.patientCoverage.deleteMany({ where: { tenantId: tid } });
      await prisma.googleReview.deleteMany({ where: { tenantId: tid } });
      await prisma.googleSyncRun.deleteMany({ where: { tenantId: tid } });
      await prisma.googleConnection.deleteMany({ where: { tenantId: tid } });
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

  const api = () => request(app.getHttpServer());

  // --- QA ---
  it('QA: default form auto-created with 6 criteria, 1 critical, pass mark 80', async () => {
    const res = await api().get('/api/v1/qa/forms/default').set('Authorization', `Bearer ${ownerToken}`).expect(200);
    expect(res.body.isDefault).toBe(true);
    expect(res.body.passMark).toBe(80);
    expect(res.body.criteria).toHaveLength(6);
    expect(res.body.criteria.filter((c: any) => c.isCritical)).toHaveLength(1);
    formCriteria = Object.fromEntries(res.body.criteria.map((c: any) => [c.key, c.id]));
    expect(formCriteria.correct_info).toBeTruthy();
  });

  it('QA: AI-Judge suggestion on a good conversation (greeting/booking/closing yes, dialect 5, no flags)', async () => {
    const res = await api().get(`/api/v1/qa/suggest/${convGood.id}`).set('Authorization', `Bearer ${ownerToken}`).expect(200);
    const byKey = Object.fromEntries(res.body.suggested.map((s: any) => [s.key, s]));
    expect(byKey.greeting.value).toBe(1);
    expect(byKey.booking.value).toBe(1);
    expect(byKey.closing.value).toBe(1);
    expect(byKey.dialect.value).toBe(5);
    expect(res.body.flags).toEqual([]);
    expect(res.body.note).toMatch(/human confirms/);
  });

  it('QA: suggestion flags the unanswered patient message + unfinished booking', async () => {
    const res = await api().get(`/api/v1/qa/suggest/${convBad.id}`).set('Authorization', `Bearer ${ownerToken}`).expect(200);
    expect(res.body.flags.some((f: any) => f.flag === 'Unanswered patient message')).toBe(true);
    expect(res.body.flags.some((f: any) => f.flag === 'Booking request not completed')).toBe(true);
  });

  it('QA: receptionist cannot create an evaluation (403); owner creates a draft prefilled from the suggestion', async () => {
    await api()
      .post('/api/v1/qa/evaluations')
      .set('Authorization', `Bearer ${receptionistToken}`)
      .send({ branchId: branchA.id, conversationId: convGood.id })
      .expect(403);
    const res = await api()
      .post('/api/v1/qa/evaluations')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id, conversationId: convGood.id })
      .expect(201);
    expect(res.body.status).toBe('DRAFT');
    expect(res.body.answers).toHaveLength(6);
    eval1Id = res.body.id;
  });

  it('QA: you cannot evaluate a conversation you handled (400)', async () => {
    const own = await prisma.conversation.create({
      data: { tenantId: tenantA.id, branchId: branchA.id, patientId: patientA.id, channel: 'WHATSAPP', assignedToUserId: ownerUser.id, status: 'OPEN' },
    });
    await api()
      .post('/api/v1/qa/evaluations')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id, conversationId: own.id })
      .expect(400);
  });

  it('QA: submit the good evaluation → 94.4, passed', async () => {
    const answers = [
      { criterionId: formCriteria.greeting, value: 1 },
      { criterionId: formCriteria.understanding, value: 4 },
      { criterionId: formCriteria.correct_info, value: 1 },
      { criterionId: formCriteria.booking, value: 1 },
      { criterionId: formCriteria.dialect, value: 5 },
      { criterionId: formCriteria.closing, value: 1 },
    ];
    const res = await api()
      .patch(`/api/v1/qa/evaluations/${eval1Id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ answers, status: 'SUBMITTED' })
      .expect(200);
    expect(res.body.scorePct).toBe(94.4);
    expect(res.body.passed).toBe(true);
    expect(res.body.autoFailed).toBe(false);
  });

  it('QA: critical fail → score 0, auto-failed, not passed', async () => {
    const draft = await api()
      .post('/api/v1/qa/evaluations')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id, conversationId: convBad.id })
      .expect(201);
    eval2Id = draft.body.id;
    const answers = [
      { criterionId: formCriteria.greeting, value: 1 },
      { criterionId: formCriteria.understanding, value: 4 },
      { criterionId: formCriteria.correct_info, value: 0 },
      { criterionId: formCriteria.booking, value: 0 },
      { criterionId: formCriteria.dialect, value: 5 },
      { criterionId: formCriteria.closing, value: 0 },
    ];
    const res = await api()
      .patch(`/api/v1/qa/evaluations/${eval2Id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ answers, status: 'SUBMITTED' })
      .expect(200);
    expect(res.body.scorePct).toBe(0);
    expect(res.body.autoFailed).toBe(true);
    expect(res.body.passed).toBe(false);
  });

  it('QA: dispute → resolve works; invalid transition (DRAFT → RESOLVED) → 400; void a draft', async () => {
    const disputed = await api()
      .patch(`/api/v1/qa/evaluations/${eval1Id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'DISPUTED' })
      .expect(200);
    expect(disputed.body.status).toBe('DISPUTED');
    const resolved = await api()
      .patch(`/api/v1/qa/evaluations/${eval1Id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'RESOLVED' })
      .expect(200);
    expect(resolved.body.status).toBe('RESOLVED');

    const draft = await api()
      .post('/api/v1/qa/evaluations')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id, conversationId: convFresh.id })
      .expect(201);
    await api()
      .patch(`/api/v1/qa/evaluations/${draft.body.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'RESOLVED' })
      .expect(400);
    const voided = await api()
      .patch(`/api/v1/qa/evaluations/${draft.body.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'VOID' })
      .expect(200);
    expect(voided.body.status).toBe('VOID');
  });

  it('QA: dashboard aggregates (avg 47.2, pass rate 50, worst first, per-agent + per-channel)', async () => {
    const res = await api().get('/api/v1/qa/dashboard').set('Authorization', `Bearer ${ownerToken}`).expect(200);
    expect(res.body.evaluatedCount).toBe(2);
    expect(res.body.averageScore).toBe(47.2);
    expect(res.body.passRate).toBe(50);
    expect(res.body.passedCount).toBe(1);
    expect(res.body.autoFailedCount).toBe(1);
    expect(res.body.worst[0].scorePct).toBe(0);
    expect(res.body.worst[0].channel).toBe('WHATSAPP');
    expect(res.body.worst[0].patientName).toBe('مريض تجريبي 5');
    expect(res.body.perAgent).toHaveLength(1);
    expect(res.body.perAgent[0].agent).toBe('Receptionist');
    expect(res.body.perAgent[0].count).toBe(2);
    expect(res.body.perChannel.find((c: any) => c.channel === 'WHATSAPP').count).toBe(2);
  });

  it('Tenants: branch dropdown list is tenant-scoped (name + city, never raw ids to type)', async () => {
    const res = await api().get('/api/v1/tenants/branches').set('Authorization', `Bearer ${ownerToken}`).expect(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].name).toBe('عيادة النور');
    expect(res.body[0].city).toBe('Riyadh');
    expect(res.body[0].address).toBe('شارع الملك فهد 12');
    const resB = await api().get('/api/v1/tenants/branches').set('Authorization', `Bearer ${ownerBToken}`).expect(200);
    expect(resB.body).toHaveLength(1);
    expect(resB.body[0].name).toBe('فرع ب');
    await api().get('/api/v1/tenants/branches').expect(401);
  });

  it('QA: sampling 100% → review inbox picks the unreviewed conversation', async () => {
    await api()
      .patch('/api/v1/qa/sampling')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ samplePercent: 100, maxPerDay: 20 })
      .expect(200);
    const res = await api().get('/api/v1/qa/review-inbox').set('Authorization', `Bearer ${ownerToken}`).expect(200);
    expect(res.body.totalUnreviewed).toBeGreaterThanOrEqual(1);
    expect(res.body.picked.map((c: any) => c.id)).toContain(convFresh.id);
    expect(res.body.picked.find((c: any) => c.id === convFresh.id).suggestion).toBeTruthy();
  });

  it('QA: flags — create, list, confirm', async () => {
    const created = await api()
      .post('/api/v1/qa/flags')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id, conversationId: convBad.id, category: 'UX', flag: 'Booking request not completed', detail: 'patient asked, no confirmation sent' })
      .expect(201);
    expect(created.body.status).toBe('OPEN');
    const list = await api().get('/api/v1/qa/flags').set('Authorization', `Bearer ${ownerToken}`).expect(200);
    expect(list.body.some((f: any) => f.id === created.body.id)).toBe(true);
    const confirmed = await api()
      .patch(`/api/v1/qa/flags/${created.body.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'CONFIRMED' })
      .expect(200);
    expect(confirmed.body.status).toBe('CONFIRMED');
  });

  // --- Insurance (nphies) ---
  let coverageId = '';
  let eligibilityId = '';
  let priorAuthId = '';

  it('Insurance: coverage created and listed for the patient', async () => {
    const res = await api()
      .post('/api/v1/insurance/coverages')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id, patientId: patientA.id, insurerName: 'بوبا العربية', insurerCode: 'BUPA', policyNumber: 'POL-1001', memberId: 'MEM-1001' })
      .expect(201);
    coverageId = res.body.id;
    expect(res.body.status).toBe('ACTIVE');
    const list = await api()
      .get(`/api/v1/insurance/coverages?patientId=${patientA.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(list.body).toHaveLength(1);
  });

  it('Insurance: eligibility starts PENDING + NOT_CONNECTED (no fake live reply); receptionist confirms it manually', async () => {
    const created = await api()
      .post('/api/v1/insurance/eligibility')
      .set('Authorization', `Bearer ${receptionistToken}`)
      .send({ branchId: branchA.id, patientId: patientA.id, coverageId, purpose: 'VALIDATION' })
      .expect(201);
    expect(created.body.status).toBe('PENDING');
    expect(created.body.providerStatus).toBe('NOT_CONNECTED');
    eligibilityId = created.body.id;
    const confirmed = await api()
      .patch(`/api/v1/insurance/eligibility/${eligibilityId}/confirm`)
      .set('Authorization', `Bearer ${receptionistToken}`)
      .send({ status: 'ELIGIBLE', responseRef: 'ELG-2026-100', benefits: { covered: ['كشف', 'أشعة'], copaySar: 50 }, notes: 'confirmed by phone with the insurer' })
      .expect(200);
    expect(confirmed.body.status).toBe('ELIGIBLE');
    expect(confirmed.body.responseRef).toBe('ELG-2026-100');
    expect(confirmed.body.copaySar).toBe(50);
    // A confirmed check cannot be confirmed again.
    await api()
      .patch(`/api/v1/insurance/eligibility/${eligibilityId}/confirm`)
      .set('Authorization', `Bearer ${receptionistToken}`)
      .send({ status: 'ELIGIBLE' })
      .expect(400);
  });

  it('Insurance: prior auth DRAFT → REQUESTED → APPROVED needs its auth number', async () => {
    const created = await api()
      .post('/api/v1/insurance/prior-auths')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id, patientId: patientA.id, coverageId, serviceDescription: 'أشعة سينية للأسنان' })
      .expect(201);
    expect(created.body.status).toBe('DRAFT');
    priorAuthId = created.body.id;
    const requested = await api()
      .patch(`/api/v1/insurance/prior-auths/${priorAuthId}/request`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(requested.body.status).toBe('REQUESTED');
    await api()
      .patch(`/api/v1/insurance/prior-auths/${priorAuthId}/decide`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'APPROVED' })
      .expect(400);
    const approved = await api()
      .patch(`/api/v1/insurance/prior-auths/${priorAuthId}/decide`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'APPROVED', authNumber: 'AUTH-2026-500' })
      .expect(200);
    expect(approved.body.status).toBe('APPROVED');
    expect(approved.body.authNumber).toBe('AUTH-2026-500');
  });

  it('Insurance: claim from invoice splits 80/20 (CLM-0001) → ready → submit (queued, NOT_CONNECTED) → adjudicate', async () => {
    const created = await api()
      .post('/api/v1/insurance/claims')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id, patientId: patientA.id, invoiceId: invoice1.id, coverageId, insurerName: 'بوبا العربية', insurerCode: 'BUPA', coveragePct: 80, diagnosisCodes: ['K02.1'], serviceCodes: ['SBS-001'], authorizationRef: 'AUTH-2026-500' })
      .expect(201);
    expect(created.body.claimNumber).toBe('CLM-0001');
    expect(created.body.totalSar).toBe(500);
    expect(created.body.insurerShareSar).toBe(400);
    expect(created.body.patientShareSar).toBe(100);
    expect(created.body.ready).toBe(true);
    claim1Id = created.body.id;
    const ready = await api()
      .patch(`/api/v1/insurance/claims/${claim1Id}/ready`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(ready.body.status).toBe('READY');
    const submitted = await api()
      .patch(`/api/v1/insurance/claims/${claim1Id}/submit`)
      .set('Authorization', `Bearer ${financeToken}`)
      .expect(200);
    expect(submitted.body.status).toBe('SUBMITTED');
    expect(submitted.body.providerStatus).toBe('NOT_CONNECTED');
    expect(submitted.body.submittedAt).toBeTruthy();
    const adjudicated = await api()
      .patch(`/api/v1/insurance/claims/${claim1Id}/adjudicate`)
      .set('Authorization', `Bearer ${financeToken}`)
      .send({ status: 'APPROVED', remittanceRef: 'REM-2026-001', adjudicationNotes: 'approved by payer' })
      .expect(200);
    expect(adjudicated.body.status).toBe('APPROVED');
    expect(adjudicated.body.remittanceRef).toBe('REM-2026-001');
  });

  it('Insurance: claim without diagnosis codes is not ready (400 on ready)', async () => {
    const created = await api()
      .post('/api/v1/insurance/claims')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id, patientId: patientA.id, invoiceId: invoice2.id, coverageId, insurerName: 'بوبا العربية', insurerCode: 'BUPA', coveragePct: 80 })
      .expect(201);
    expect(created.body.ready).toBe(false);
    expect(created.body.missing).toContain('diagnosisCodes');
    await api()
      .patch(`/api/v1/insurance/claims/${created.body.id}/ready`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(400);
  });

  it('Insurance: dashboard totals (2 claims, outstanding insurer share 400)', async () => {
    const res = await api().get('/api/v1/insurance/dashboard').set('Authorization', `Bearer ${ownerToken}`).expect(200);
    expect(res.body.totalClaims).toBe(2);
    expect(res.body.outstandingInsurerShareSar).toBe(400);
    expect(res.body.byStatus.find((s: any) => s.status === 'APPROVED').count).toBe(1);
    expect(res.body.byStatus.find((s: any) => s.status === 'DRAFT').count).toBe(1);
  });

  // --- Google ---
  it('Google: connect reports PENDING_CONFIG with no OAuth URL (no credentials exist)', async () => {
    const res = await api()
      .post('/api/v1/google/connect')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id })
      .expect(201);
    expect(res.body.status).toBe('PENDING_CONFIG');
    expect(res.body.configured).toBe(false);
    expect(res.body.oauthUrl).toBeNull();
  });

  it('Google: manual connection + NAP sync run — all fields MATCH', async () => {
    const conn = await api()
      .post('/api/v1/google/connections')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id, profileName: 'عيادة النور', placeId: 'ChIJ-EXAMPLE', accountEmail: 'clinic@example.sa', address: 'شارع الملك فهد 12', phone: '0551234567' })
      .expect(201);
    expect(conn.body.status).toBe('CONNECTED_MANUAL');
    connectionId = conn.body.id;
    const run1 = await api()
      .post('/api/v1/google/sync-runs')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id })
      .expect(201);
    expect(run1.body.status).toBe('COMPLETED');
    expect(run1.body.fieldResults.every((f: any) => f.state === 'MATCH')).toBe(true);
    expect(run1.body.note).toMatch(/not a live GBP API call/);
  });

  it('Google: profile phone changed → next sync run shows phone MISMATCH', async () => {
    await api()
      .patch(`/api/v1/google/connections/${connectionId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ phone: '0559999999' })
      .expect(200);
    const run2 = await api()
      .post('/api/v1/google/sync-runs')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id })
      .expect(201);
    expect(run2.body.status).toBe('COMPLETED');
    expect(run2.body.fieldResults.find((f: any) => f.field === 'phone').state).toBe('MISMATCH');
    expect(run2.body.fieldResults.find((f: any) => f.field === 'name').state).toBe('MATCH');
    const runs = await api().get('/api/v1/google/sync-runs').set('Authorization', `Bearer ${ownerToken}`).expect(200);
    expect(runs.body).toHaveLength(2);
  });

  it('Google: reviews — add, draft a reply (draft only, never posted live), list', async () => {
    const review = await api()
      .post('/api/v1/google/reviews')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id, reviewerName: 'أم سارة', rating: 5, text: 'عيادة ممتازة والاستقبال راقي' })
      .expect(201);
    expect(review.body.rating).toBe(5);
    const replied = await api()
      .patch(`/api/v1/google/reviews/${review.body.id}/reply`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ reply: 'شكراً لثقتك، نورتينا' })
      .expect(200);
    expect(replied.body.replyDraft).toBe('شكراً لثقتك، نورتينا');
    const list = await api().get('/api/v1/google/reviews').set('Authorization', `Bearer ${ownerToken}`).expect(200);
    expect(list.body).toHaveLength(1);
  });

  it('Google: Reserve readiness — deep link correct, partner step open, bad service name + no price flagged', async () => {
    const res = await api()
      .get(`/api/v1/google/reserve-readiness?branchId=${branchA.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(res.body.bookingDeepLink).toBe(`/clinic/${tenantA.slug}/booking?branchId=${branchA.id}`);
    expect(res.body.ready).toBe(false);
    const byKey = Object.fromEntries(res.body.items.map((i: any) => [i.key, i]));
    expect(byKey.gbp_connected.passed).toBe(true);
    expect(byKey.nap_matches.passed).toBe(false); // phone was changed above
    expect(byKey.services_compliant.passed).toBe(false);
    expect(byKey.price_upfront.passed).toBe(false);
    expect(byKey.no_login_wall.passed).toBe(true);
    expect(byKey.actions_center.passed).toBe(false);
    expect(byKey.actions_center.detail).toMatch(/approved scheduling partner/);
    expect(res.body.note).toMatch(/does not claim/);
  });

  // --- Isolation + AI regression ---
  it('Tenant isolation: tenant B cannot read tenant A claim/evaluation, sees no Google connections', async () => {
    await api().get(`/api/v1/insurance/claims/${claim1Id}`).set('Authorization', `Bearer ${ownerBToken}`).expect(404);
    await api().get(`/api/v1/qa/evaluations/${eval1Id}`).set('Authorization', `Bearer ${ownerBToken}`).expect(404);
    const conns = await api().get('/api/v1/google/connections').set('Authorization', `Bearer ${ownerBToken}`).expect(200);
    expect(conns.body).toHaveLength(0);
  });

  it('AI wiring regression: no token → 401; valid token + other intent → no execution', async () => {
    await api().post('/api/v1/ai/chat').send({ message: 'كم سعر الكشف؟' }).expect(401);
    const res = await api()
      .post('/api/v1/ai/chat')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ message: 'كم سعر الكشف؟', patientId: patientA.id, branchId: branchA.id })
      .expect(201);
    expect(res.body.executed).toBe(false);
  });
});
