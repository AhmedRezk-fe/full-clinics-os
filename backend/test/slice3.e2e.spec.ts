// Slice 3 END-TO-END test — the complete feature, everything connected:
//   public clinic site (resolve by slug) → public booking → invoice + pay
//   → finance recording (auto income from invoice + manual expense + profit
//   per branch) + AI chat cases (401 without token, AR + EN intent → execute).
// No manual steps, no mocks of the backend itself: real Nest app, real
// Prisma, real Postgres (CI), real HTTP via supertest.
//
// DUAL TEST (Section 5 of the Full-Test Protocol): this file runs with the
// SAME command locally and in CI (`npm test` — Jest roots include test/).
// Locally it SKIPS when DATABASE_URL is unset: this sandbox has no
// Postgres, so the E2E cannot execute here; it runs in CI on the real
// Postgres+Redis services. The skip is loud (console warning) and the
// report states it — never claim an E2E that did not run.
// The ONLY fake in this file is the AI service's HTTP client: the Python
// AI service is not running in the backend CI job, so the backend-side
// wiring (JWT → intent → Backend executes) is tested with a fake client
// returning the same intent contract; the real AI service is tested
// separately (ai-service/test_main.py + the ai-service CI smoke job).
import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { execSync } from 'child_process';
import * as path from 'path';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { AiService } from '../src/ai/ai.service';

jest.setTimeout(60000);

const hasDb = !!process.env.DATABASE_URL;
if (!hasDb) {
  // eslint-disable-next-line no-console
  console.warn('[slice3-e2e] DATABASE_URL not set — E2E SKIPPED locally (no Postgres in sandbox). Runs in CI on real Postgres.');
}

function tomorrowAt(hour: string): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const [h, m] = hour.split(':');
  d.setHours(Number(h), Number(m), 0, 0);
  return d.toISOString();
}

(hasDb ? describe : describe.skip)('Slice 3 E2E — public site → booking → finance (+ AI)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const run = `e2e3-${Date.now()}`;
  let tenantA: any;
  let tenantB: any;
  let branchA: any;
  let branchB: any;
  let doctorA: any;
  let serviceA: any;
  let patientA: any;
  let ownerToken = '';
  let doctorToken = '';
  let ownerBToken = '';
  let publicApptId = '';
  let invoiceId = '';
  let commissionId = '';

  beforeAll(async () => {
    // Self-bootstrapping schema: CI's Postgres service starts EMPTY (no
    // tables) and the workflow has no migrate step yet. Apply the pending
    // migrations here so the E2E runs with the SAME `npm test` command
    // locally and in CI. (A `prisma migrate deploy` step in the CI backend
    // job is the cleaner long-term home for this — see the PR body — but
    // the suite must not depend on it.) Runs once, before the app boots.
    // Sandbox note: the Prisma CLI's HTTP client ignores the proxy, so
    // engine downloads fail here with TLS ECONNRESET — when pre-downloaded
    // engines exist in ~/.cache/prisma-engines, point the CLI at them.
    // In CI (direct network) the vars are absent and the CLI downloads.
    try {
      const fs = require('fs');
      const enginesDir = path.join(process.env.HOME ?? '', '.cache', 'prisma-engines');
      const engineEnv: Record<string, string> = {};
      const schemaEngine = path.join(enginesDir, 'schema-engine');
      if (fs.existsSync(schemaEngine)) engineEnv.PRISMA_SCHEMA_ENGINE_BINARY = schemaEngine;
      // The runtime wants the platform-named library file.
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
      throw new Error(`slice3-e2e: prisma migrate deploy failed: ${out || e.message}`);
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
        if (/Sara/i.test(msg)) {
          return {
            intent: 'book',
            doctor: 'د. سارة أحمد',
            service: 'كشف عام',
            date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
            time: '14:00',
            confidence: 0.9,
          };
        }
        return { intent: 'other', reply_ar: 'أهلاً بيك', confidence: 0.9 };
      },
    };

    // --- Seed: two isolated tenants (A = the clinic under test, B = the
    // neighbour that must never leak into A's data) ---
    tenantA = await prisma.tenant.create({
      data: { name: `E2E Clinic A ${run}`, slug: `e2e-a-${run}`, financeEnabled: false },
    });
    tenantB = await prisma.tenant.create({
      data: { name: `E2E Clinic B ${run}`, slug: `e2e-b-${run}`, financeEnabled: true },
    });
    branchA = await prisma.branch.create({ data: { tenantId: tenantA.id, name: 'الرياض — الفرع الرئيسي', city: 'Riyadh' } });
    branchB = await prisma.branch.create({ data: { tenantId: tenantB.id, name: 'جدة — الفرع الرئيسي', city: 'Jeddah' } });
    doctorA = await prisma.doctor.create({
      data: { tenantId: tenantA.id, branchId: branchA.id, name: 'د. سارة أحمد', specialty: 'طب أسنان' },
    });
    await prisma.doctor.create({
      data: { tenantId: tenantB.id, branchId: branchB.id, name: 'د. غريب', specialty: 'جلدية' },
    });
    serviceA = await prisma.service.create({
      data: { tenantId: tenantA.id, branchId: branchA.id, doctorId: doctorA.id, name: 'كشف عام', durationMin: 30, priceSar: 200 },
    });
    patientA = await prisma.patient.create({
      data: { tenantId: tenantA.id, branchId: branchA.id, name: 'مريض تجريبي', phone: '+966500000001', marketingConsent: true },
    });
    await prisma.user.create({
      data: { tenantId: tenantA.id, branchId: branchA.id, email: `owner-${run}@e2e.test`, name: 'Owner', role: 'OWNER' },
    });
    await prisma.user.create({
      data: { tenantId: tenantA.id, branchId: branchA.id, email: `doctor-${run}@e2e.test`, name: 'د. سارة أحمد', role: 'DOCTOR', doctorId: doctorA.id },
    });
    await prisma.user.create({
      data: { tenantId: tenantB.id, branchId: branchB.id, email: `owner-b-${run}@e2e.test`, name: 'Owner B', role: 'OWNER' },
    });

    const login = async (tenantId: string, email: string) => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ tenantId, email })
        .expect(201);
      return res.body.accessToken as string;
    };
    ownerToken = await login(tenantA.id, `owner-${run}@e2e.test`);
    doctorToken = await login(tenantA.id, `doctor-${run}@e2e.test`);
    ownerBToken = await login(tenantB.id, `owner-b-${run}@e2e.test`);
  });

  afterAll(async () => {
    // Guarded: if beforeAll failed (no DB / migrate failed), there is
    // nothing to clean up and `app`/`prisma` may be undefined.
    if (!app || !prisma) return;
    // Clean up every row this run created (reverse FK order).
    for (const tid of [tenantA?.id, tenantB?.id]) {
      if (!tid) continue;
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

  // --- 1. Public clinic site resolves by slug, never leaks another tenant ---
  it('public site: resolves tenant A by slug, 404 for unknown slug', async () => {
    const ok = await request(app.getHttpServer()).get(`/api/v1/public/e2e-a-${run}`).expect(200);
    expect(ok.body.slug).toBe(`e2e-a-${run}`);
    expect(ok.body.name).toContain('E2E Clinic A');
    // Public payload must NOT expose internal flags.
    expect(ok.body.financeEnabled).toBeUndefined();
    expect(ok.body.customDomain).toBeUndefined();
    await request(app.getHttpServer()).get('/api/v1/public/no-such-clinic').expect(404);
  });

  it('public doctors/services/branches: only tenant A rows, never tenant B', async () => {
    const doctors = await request(app.getHttpServer()).get(`/api/v1/public/e2e-a-${run}/doctors`).expect(200);
    expect(doctors.body.map((d: any) => d.name)).toEqual(['د. سارة أحمد']);
    const services = await request(app.getHttpServer()).get(`/api/v1/public/e2e-a-${run}/services`).expect(200);
    expect(services.body.map((s: any) => s.name)).toEqual(['كشف عام']);
    const branches = await request(app.getHttpServer()).get(`/api/v1/public/e2e-a-${run}/branches`).expect(200);
    expect(branches.body).toHaveLength(1);
    expect(branches.body[0].city).toBe('Riyadh');
  });

  // --- 2. Public booking flow (no auth) ---
  it('public booking: creates a PENDING appointment; same slot twice → 409', async () => {
    const startsAt = tomorrowAt('11:00');
    const res = await request(app.getHttpServer())
      .post(`/api/v1/public/e2e-a-${run}/bookings`)
      .send({ branchId: branchA.id, doctorId: doctorA.id, serviceId: serviceA.id, name: 'مريض جديد', phone: '+966500000002', startsAt })
      .expect(201);
    expect(res.body.status).toBe('PENDING');
    publicApptId = res.body.id;
    await request(app.getHttpServer())
      .post(`/api/v1/public/e2e-a-${run}/bookings`)
      .send({ branchId: branchA.id, doctorId: doctorA.id, serviceId: serviceA.id, name: 'مريض آخر', phone: '+966500000003', startsAt })
      .expect(409);
  });

  it('public booking: another tenant’s service → 404 (no cross-tenant booking)', async () => {
    const otherService = await prisma.service.findFirst({ where: { tenantId: tenantB.id } });
    // Tenant B has no service seeded; create the isolation check via a
    // doctor from B instead — the service lookup is tenant-scoped the same way.
    const otherDoctor = await prisma.doctor.findFirst({ where: { tenantId: tenantB.id } });
    expect(otherService).toBeNull();
    await request(app.getHttpServer())
      .post(`/api/v1/public/e2e-a-${run}/bookings`)
      .send({ branchId: branchA.id, doctorId: otherDoctor!.id, serviceId: serviceA.id, name: 'x', phone: '+966500000004', startsAt: tomorrowAt('12:00') })
      .expect(404);
  });

  // --- 3. Website pages: draft is invisible publicly, published is visible ---
  it('website pages: draft page 404s publicly; after publish it is public', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/v1/website/pages')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ slug: 'home', kind: 'HOME', title: 'أهلاً بيك', body: { hero: 'مرحباً' }, seoTitle: 'عيادة تجريبية' })
      .expect(201);
    await request(app.getHttpServer()).get(`/api/v1/public/e2e-a-${run}/pages/home`).expect(404);
    await request(app.getHttpServer())
      .patch(`/api/v1/website/pages/${created.body.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ published: true })
      .expect(200);
    const pub = await request(app.getHttpServer()).get(`/api/v1/public/e2e-a-${run}/pages/home`).expect(200);
    expect(pub.body.title).toBe('أهلاً بيك');
  });

  // --- 4. Finance add-on gate ---
  it('finance gate: disabled → status false + report/income 404; enable → 200', async () => {
    const status = await request(app.getHttpServer())
      .get('/api/v1/finance/status')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(status.body.enabled).toBe(false);
    await request(app.getHttpServer()).get('/api/v1/finance/report').set('Authorization', `Bearer ${ownerToken}`).expect(404);
    await request(app.getHttpServer()).get('/api/v1/finance/income').set('Authorization', `Bearer ${ownerToken}`).expect(404);
    // A non-owner cannot flip the add-on.
    await request(app.getHttpServer())
      .patch('/api/v1/finance/enabled')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ enabled: true })
      .expect(403);
    await request(app.getHttpServer())
      .patch('/api/v1/finance/enabled')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ enabled: true })
      .expect(200);
    const after = await request(app.getHttpServer())
      .get('/api/v1/finance/status')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(after.body.enabled).toBe(true);
  });

  // --- 5. Billing → finance recording: invoice + pay → auto income; expense; profit ---
  it('finance flow: invoice 230 paid (200 + 15% VAT) → auto income 230; expense 50 → profit 180 for the branch', async () => {
    const inv = await request(app.getHttpServer())
      .post('/api/v1/billing/invoices')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        branchId: branchA.id,
        patientId: patientA.id,
        appointmentId: publicApptId,
        sellerName: 'E2E Clinic A',
        lines: [{ description: 'كشف عام', quantity: 1, unitPriceSar: 200 }],
      })
      .expect(201);
    invoiceId = inv.body.id;
    // Invoice total is 230 (200 + 15% VAT) — payments must sum exactly to it.
    await request(app.getHttpServer())
      .post(`/api/v1/billing/invoices/${invoiceId}/payments`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ payments: [{ method: 'MADA', amountSar: 230 }] })
      .expect(201);
    const income = await request(app.getHttpServer())
      .get('/api/v1/finance/income')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    const auto = income.body.find((r: any) => r.source === 'INVOICE');
    expect(auto).toBeDefined();
    expect(auto.amountSar).toBe(230);
    expect(auto.branchId).toBe(branchA.id);
    await request(app.getHttpServer())
      .post('/api/v1/finance/expenses')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id, category: 'RENT', amountSar: 50, note: 'إيجار تجريبي' })
      .expect(201);
    const report = await request(app.getHttpServer())
      .get('/api/v1/finance/report')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(report.body.perBranch[branchA.id]).toEqual({ incomeSar: 230, expenseSar: 50, profitSar: 180 });
    expect(report.body.total).toEqual({ incomeSar: 230, expenseSar: 50, profitSar: 180 });
  });

  it('finance isolation: tenant B owner sees 404 on tenant A finance data', async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/billing/invoices/${invoiceId}`)
      .set('Authorization', `Bearer ${ownerBToken}`)
      .expect(404);
    const reportB = await request(app.getHttpServer())
      .get('/api/v1/finance/report')
      .set('Authorization', `Bearer ${ownerBToken}`)
      .expect(200);
    // Tenant B has no income/expenses of its own.
    expect(reportB.body.total).toEqual({ incomeSar: 0, expenseSar: 0, profitSar: 0 });
  });

  // --- 6. Doctor commissions: doctor sees only their own rows ---
  it('commissions: owner records + pays; doctor sees only their own rows', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/v1/finance/commissions')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchId: branchA.id, doctorId: doctorA.id, invoiceId, amountSar: 60, note: 'عمولة كشف' })
      .expect(201);
    commissionId = created.body.id;
    const asDoctor = await request(app.getHttpServer())
      .get('/api/v1/finance/commissions')
      .set('Authorization', `Bearer ${doctorToken}`)
      .expect(200);
    expect(asDoctor.body.map((c: any) => c.id)).toContain(commissionId);
    await request(app.getHttpServer())
      .post(`/api/v1/finance/commissions/${commissionId}/pay`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(201);
    const after = await request(app.getHttpServer())
      .get('/api/v1/finance/commissions')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(after.body.find((c: any) => c.id === commissionId).status).toBe('PAID');
  });

  // --- 7. AI chat: 401 without token; AR + EN intent → executed booking ---
  it('AI chat: no token → 401', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/ai/chat')
      .send({ message: 'احجز مع د. سارة أحمد' })
      .expect(401);
  });

  it('AI chat (Arabic): booking intent → executed appointment in tenant A', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/ai/chat')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ message: 'احجز مع د. سارة أحمد كشف عام بكرة الساعة 10', patientId: patientA.id, branchId: branchA.id, channel: 'WHATSAPP' })
      .expect(201);
    expect(res.body.executed).toBe(true);
    expect(res.body.appointment.doctorId).toBe(doctorA.id);
    expect(res.body.appointment.sourceChannel).toBe('WHATSAPP');
  });

  it('AI chat (English): booking intent → executed appointment in tenant A', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/ai/chat')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ message: 'Book with Sara general checkup tomorrow 10am', patientId: patientA.id, branchId: branchA.id, channel: 'WEBSITE' })
      .expect(201);
    expect(res.body.executed).toBe(true);
    expect(res.body.appointment.doctorId).toBe(doctorA.id);
  });

  it('AI chat: non-booking intent → no execution, no side effects', async () => {
    const before = await prisma.appointment.count({ where: { tenantId: tenantA.id } });
    const res = await request(app.getHttpServer())
      .post('/api/v1/ai/chat')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ message: 'كم سعر الكشف؟', patientId: patientA.id, branchId: branchA.id })
      .expect(201);
    expect(res.body.executed).toBe(false);
    expect(await prisma.appointment.count({ where: { tenantId: tenantA.id } })).toBe(before);
  });
});
