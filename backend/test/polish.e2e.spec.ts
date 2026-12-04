// Frontend-Polish END-TO-END test:
//   by-slug (public 200/404) → signup step-2 (creates tenant+branch+OWNER,
//   duplicate clinic name gets a suffixed slug) → login with the new owner
//   → directory (tenant-scoped: A never sees B) → EMR patients list
//   (clinical roles only, 403 for receptionist) → unauthenticated
//   dashboard endpoints 401 → seed idempotency (run twice, same counts).
// Real Nest app, real Prisma, real Postgres, real HTTP via supertest.
//
// DUAL TEST (Section 5 of the Full-Test Protocol): same command locally
// and in CI (`npm test`). Locally it SKIPS when DATABASE_URL is unset.
import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { execSync } from 'child_process';
import * as path from 'path';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

jest.setTimeout(120000);

const hasDb = !!process.env.DATABASE_URL;
if (!hasDb) {
  // eslint-disable-next-line no-console
  console.warn('[polish-e2e] DATABASE_URL not set — E2E SKIPPED locally. Runs in CI on real Postgres.');
}

(hasDb ? describe : describe.skip)('Frontend Polish E2E — by-slug, signup step-2, directory, patients list, 401s, seed idempotency', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const run = `polish-${Date.now()}`;
  let tenantA: any;
  let tenantB: any;
  let branchA: any;
  let doctorA: any;
  let patientA: any;
  let ownerToken = '';
  let receptionistToken = '';
  let ownerBToken = '';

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
      throw new Error(`polish-e2e: prisma migrate deploy failed: ${out || e.message}`);
    }

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
    app.setGlobalPrefix('api/v1');
    await app.init();
    prisma = app.get(PrismaService);

    tenantA = await prisma.tenant.create({ data: { name: `Polish Clinic A ${run}`, slug: `polish-a-${run}` } });
    tenantB = await prisma.tenant.create({ data: { name: `Polish Clinic B ${run}`, slug: `polish-b-${run}` } });
    branchA = await prisma.branch.create({ data: { tenantId: tenantA.id, name: 'الرياض — الفرع الرئيسي', city: 'Riyadh' } });
    const branchB = await prisma.branch.create({ data: { tenantId: tenantB.id, name: 'جدة — الفرع الرئيسي', city: 'Jeddah' } });
    doctorA = await prisma.doctor.create({ data: { tenantId: tenantA.id, branchId: branchA.id, name: 'د. سارة أحمد', specialty: 'طب أسنان' } });
    await prisma.doctor.create({ data: { tenantId: tenantB.id, branchId: branchB.id, name: 'د. غريب', specialty: 'جلدية' } });
    await prisma.service.create({ data: { tenantId: tenantA.id, branchId: branchA.id, doctorId: doctorA.id, name: 'كشف عام', durationMin: 30, priceSar: 200 } });
    patientA = await prisma.patient.create({ data: { tenantId: tenantA.id, branchId: branchA.id, name: 'مريض تجريبي', phone: '+966500000001', marketingConsent: true } });
    await prisma.user.create({ data: { tenantId: tenantA.id, branchId: branchA.id, email: `owner-${run}@e2e.test`, name: 'Owner', role: 'OWNER' } });
    await prisma.user.create({ data: { tenantId: tenantA.id, branchId: branchA.id, email: `receptionist-${run}@e2e.test`, name: 'Receptionist', role: 'RECEPTIONIST' } });
    await prisma.user.create({ data: { tenantId: tenantB.id, branchId: branchB.id, email: `owner-b-${run}@e2e.test`, name: 'Owner B', role: 'OWNER' } });

    const login = async (tenantId: string, email: string) => {
      const res = await request(app.getHttpServer()).post('/api/v1/auth/login').send({ tenantId, email }).expect(201);
      return res.body.accessToken as string;
    };
    ownerToken = await login(tenantA.id, `owner-${run}@e2e.test`);
    receptionistToken = await login(tenantA.id, `receptionist-${run}@e2e.test`);
    ownerBToken = await login(tenantB.id, `owner-b-${run}@e2e.test`);
  });

  afterAll(async () => {
    if (!app || !prisma) return;
    // Demo-tenant cleanup (seed idempotency test) + our own tenants.
    const demo = await prisma.tenant.findUnique({ where: { slug: 'demo-dental-riyadh' } });
    const ids = [tenantA?.id, tenantB?.id, demo?.id].filter(Boolean);
    for (const tid of ids) {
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
      await prisma.audienceSegment.deleteMany({ where: { tenantId: tid } });
      await prisma.campaign.deleteMany({ where: { tenantId: tid } });
      await prisma.campaignTemplate.deleteMany({ where: { tenantId: tid } });
      await prisma.refund.deleteMany({ where: { tenantId: tid } });
      await prisma.payment.deleteMany({ where: { tenantId: tid } });
      await prisma.invoiceLine.deleteMany({ where: { tenantId: tid } });
      await prisma.invoice.deleteMany({ where: { tenantId: tid } });
      await prisma.waitlistEntry.deleteMany({ where: { tenantId: tid } });
      await prisma.message.deleteMany({ where: { tenantId: tid } });
      await prisma.conversation.deleteMany({ where: { tenantId: tid } });
      await prisma.appointment.deleteMany({ where: { tenantId: tid } });
      await prisma.appointmentSeries.deleteMany({ where: { tenantId: tid } });
      await prisma.service.deleteMany({ where: { tenantId: tid } });
      await prisma.patient.deleteMany({ where: { tenantId: tid } });
      await prisma.doctor.deleteMany({ where: { tenantId: tid } });
      await prisma.user.deleteMany({ where: { tenantId: tid } });
      await prisma.branch.deleteMany({ where: { tenantId: tid } });
      await prisma.tenant.deleteMany({ where: { id: tid } });
    }
    await app.close();
  });

  it('by-slug: 200 for a known clinic, 404 for an unknown one (no auth)', async () => {
    const ok = await request(app.getHttpServer()).get(`/api/v1/tenants/public/by-slug/polish-a-${run}`).expect(200);
    expect(ok.body.id).toBe(tenantA.id);
    expect(ok.body.slug).toBe(`polish-a-${run}`);
    expect(ok.body).not.toHaveProperty('financeEnabled');
    await request(app.getHttpServer()).get('/api/v1/tenants/public/by-slug/no-such-clinic').expect(404);
  });

  it('signup step-2: creates tenant + branch + OWNER, duplicate clinic name gets a suffixed slug', async () => {
    const clinicName = `عيادة البوليش ${run}`;
    const first = await request(app.getHttpServer())
      .post('/api/v1/auth/signup/step-2')
      .send({ email: `new-owner-${run}@e2e.test`, fullName: 'مالك جديد', phone: '+966500000002', clinicName, specialty: 'أسنان', city: 'الرياض' })
      .expect(201);
    expect(first.body.accessToken).toBeTruthy();
    expect(first.body.tenant.slug).toBeTruthy();
    const tenant = await prisma.tenant.findUnique({ where: { id: first.body.tenant.id }, include: { branches: true, users: true } });
    expect(tenant?.branches).toHaveLength(1);
    expect(tenant?.users).toHaveLength(1);
    expect(tenant?.users[0].role).toBe('OWNER');
    expect(tenant?.users[0].email).toBe(`new-owner-${run}@e2e.test`);
    // Same clinic name again → a different (suffixed) slug, no 409.
    const second = await request(app.getHttpServer())
      .post('/api/v1/auth/signup/step-2')
      .send({ email: `new-owner-2-${run}@e2e.test`, fullName: 'مالك ثاني', phone: '+966500000003', clinicName, specialty: 'أسنان', city: 'جدة' })
      .expect(201);
    expect(second.body.tenant.slug).not.toBe(first.body.tenant.slug);
    // The new owner can log in with the created tenant.
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ tenantId: first.body.tenant.id, email: `new-owner-${run}@e2e.test` })
      .expect(201);
    expect(login.body.accessToken).toBeTruthy();
    // Invalid email → 400.
    await request(app.getHttpServer())
      .post('/api/v1/auth/signup/step-2')
      .send({ email: 'not-an-email', fullName: 'x', phone: '1', clinicName: 'y', city: 'z' })
      .expect(400);
    // Cleanup the two signup tenants.
    for (const tid of [first.body.tenant.id, second.body.tenant.id]) {
      await prisma.user.deleteMany({ where: { tenantId: tid } });
      await prisma.branch.deleteMany({ where: { tenantId: tid } });
      await prisma.tenant.deleteMany({ where: { id: tid } });
    }
  });

  it('directory: tenant-scoped — A sees only A, B sees only B; 401 without a token', async () => {
    await request(app.getHttpServer()).get('/api/v1/bookings/directory').expect(401);
    const a = await request(app.getHttpServer()).get('/api/v1/bookings/directory').set('Authorization', `Bearer ${ownerToken}`).expect(200);
    expect(a.body.doctors.map((d: any) => d.name)).toEqual(['د. سارة أحمد']);
    expect(a.body.patients.map((p: any) => p.name)).toEqual(['مريض تجريبي']);
    expect(a.body.branches.map((b: any) => b.city)).toEqual(['Riyadh']);
    expect(a.body.services.map((s: any) => s.name)).toEqual(['كشف عام']);
    const b = await request(app.getHttpServer()).get('/api/v1/bookings/directory').set('Authorization', `Bearer ${ownerBToken}`).expect(200);
    expect(b.body.doctors.map((d: any) => d.name)).toEqual(['د. غريب']);
    expect(b.body.patients).toEqual([]);
    expect(b.body.branches.map((br: any) => br.city)).toEqual(['Jeddah']);
  });

  it('EMR patients list: owner 200, receptionist 403, cross-tenant sees only own patients', async () => {
    const a = await request(app.getHttpServer()).get('/api/v1/emr/patients').set('Authorization', `Bearer ${ownerToken}`).expect(200);
    expect(a.body.map((p: any) => p.name)).toEqual(['مريض تجريبي']);
    await request(app.getHttpServer()).get('/api/v1/emr/patients').set('Authorization', `Bearer ${receptionistToken}`).expect(403);
    const b = await request(app.getHttpServer()).get('/api/v1/emr/patients').set('Authorization', `Bearer ${ownerBToken}`).expect(200);
    expect(b.body).toEqual([]);
    await request(app.getHttpServer()).get('/api/v1/emr/patients').expect(401);
  });

  it('unauthenticated dashboard endpoints 401 (the API side of the login redirect)', async () => {
    await request(app.getHttpServer()).get('/api/v1/bookings').expect(401);
    await request(app.getHttpServer()).get('/api/v1/inbox/conversations').expect(401);
    await request(app.getHttpServer()).get('/api/v1/billing/invoices').expect(401);
    await request(app.getHttpServer()).get('/api/v1/emr/patients').expect(401);
  });

  it('seed idempotency: run twice → same counts (1 tenant, 1 branch, 2 doctors, 3 services, 1 owner, 1 patient)', async () => {
    const seedEnv = { ...process.env, DATABASE_URL: process.env.DATABASE_URL };
    for (let i = 0; i < 2; i++) {
      execSync('npx prisma db seed', { cwd: path.resolve(__dirname, '..'), env: seedEnv, timeout: 120000, stdio: 'pipe' });
    }
    const demo = await prisma.tenant.findUnique({ where: { slug: 'demo-dental-riyadh' } });
    expect(demo).not.toBeNull();
    const [branches, doctors, services, owners, patients, appointments] = await Promise.all([
      prisma.branch.count({ where: { tenantId: demo!.id } }),
      prisma.doctor.count({ where: { tenantId: demo!.id } }),
      prisma.service.count({ where: { tenantId: demo!.id } }),
      prisma.user.count({ where: { tenantId: demo!.id, email: 'owner@demo.clinic' } }),
      prisma.patient.count({ where: { tenantId: demo!.id } }),
      prisma.appointment.count({ where: { tenantId: demo!.id } }),
    ]);
    expect(branches).toBe(1);
    expect(doctors).toBe(2);
    expect(services).toBe(3);
    expect(owners).toBe(1);
    expect(patients).toBe(1);
    expect(appointments).toBe(2); // today + tomorrow
    // Seeded conversations + visits exist (inbox / EMR are not empty).
    expect(await prisma.conversation.count({ where: { tenantId: demo!.id } })).toBe(2);
    expect(await prisma.visit.count({ where: { tenantId: demo!.id } })).toBe(2);
  });
});
