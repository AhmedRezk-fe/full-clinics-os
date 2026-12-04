// Demo seed — 1 Riyadh dental clinic, 2 doctors, 3 services, 1 branch.
// Run: npx prisma db seed  (see package.json "prisma": { "seed": ... }).
// NEVER run against production; seed data is demo-only.
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'demo-dental-riyadh' },
    update: {},
    create: { slug: 'demo-dental-riyadh', name: 'عيادة النور لطب الأسنان — تجريبي', locale: 'ar-SA' },
  });
  const branch = await prisma.branch.create({ data: { tenantId: tenant.id, name: 'فرع الرياض — العليا', city: 'الرياض' } });
  const drSara = await prisma.doctor.create({ data: { tenantId: tenant.id, branchId: branch.id, name: 'د. سارة أحمد', specialty: 'طب أسنان عام' } });
  const drOmar = await prisma.doctor.create({ data: { tenantId: tenant.id, branchId: branch.id, name: 'د. عمر خالد', specialty: 'تقويم أسنان' } });
  await prisma.service.createMany({
    data: [
      { tenantId: tenant.id, branchId: branch.id, doctorId: drSara.id, name: 'كشف عام', durationMin: 30, priceSar: 200 },
      { tenantId: tenant.id, branchId: branch.id, doctorId: drSara.id, name: 'تنظيف أسنان', durationMin: 45, priceSar: 250 },
      { tenantId: tenant.id, branchId: branch.id, doctorId: drOmar.id, name: 'تقويم — جلسة متابعة', durationMin: 30, priceSar: 300 },
    ],
  });
  // Slice 2 demo: one consented patient, one appointment, one issued invoice,
  // one approved campaign template + draft recall campaign.
  const patient = await prisma.patient.create({
    data: { tenantId: tenant.id, branchId: branch.id, name: 'مريض تجريبي', phone: '+966500000001', locale: 'ar-SA', city: 'الرياض', marketingConsent: true, lastVisitAt: new Date('2026-11-15T10:00:00Z') },
  });
  const service = await prisma.service.findFirst({ where: { tenantId: tenant.id, name: 'كشف عام' } });
  const appointment = await prisma.appointment.create({
    data: { tenantId: tenant.id, branchId: branch.id, doctorId: drSara.id, serviceId: service!.id, patientId: patient.id, startsAt: new Date('2026-12-10T10:00:00Z'), endsAt: new Date('2026-12-10T10:30:00Z'), status: 'DOCTOR_ACCEPTED', sourceChannel: 'WHATSAPP' },
  });
  await prisma.invoice.create({
    data: {
      tenantId: tenant.id, branchId: branch.id, appointmentId: appointment.id, patientId: patient.id,
      number: 'INV-RUH-0001', subtotalSar: 200, vatSar: 30, totalSar: 230, status: 'ISSUED',
      sellerName: 'عيادة النور لطب الأسنان', sellerVatNumber: '300000000000003', buyerName: patient.name, issuedAt: new Date(),
      zatcaQr: 'PENDING_ZATCA_CLEARANCE',
      lines: { create: [{ tenantId: tenant.id, description: 'كشف عام', quantity: 1, unitPriceSar: 200, amountSar: 200 }] },
    },
  });
  // Slice 3 demo: finance add-on ON for the demo clinic, one published
  // home page, one manual income row + one expense + one earned commission.
  await prisma.tenant.update({ where: { id: tenant.id }, data: { financeEnabled: true, brandColor: '#0B5FFF' } });
  await prisma.page.create({
    data: {
      tenantId: tenant.id, slug: 'home', kind: 'HOME', title: 'عيادة النور لطب الأسنان', published: true,
      body: [{ type: 'hero', title: 'عيادة النور لطب الأسنان', subtitle: 'احجز موعدك أونلاين — في دقيقة' }],
      seoTitle: 'عيادة النور لطب الأسنان — الرياض', seoDescription: 'حجز أونلاين، دكاترة أسنان، تقويم وتنظيف — فرع العليا، الرياض.', seoKeywords: 'عيادة أسنان الرياض، حجز أسنان، تقويم',
    },
  });
  await prisma.incomeEntry.create({ data: { tenantId: tenant.id, branchId: branch.id, source: 'MANUAL', category: 'products', amountSar: 150, date: new Date('2026-12-02T10:00:00Z'), method: 'CASH', note: 'بيع منتجات عناية', recordedBy: 'seed' } });
  await prisma.expense.create({ data: { tenantId: tenant.id, branchId: branch.id, category: 'RENT', amountSar: 8000, date: new Date('2026-12-01T10:00:00Z'), method: 'TRANSFER', note: 'إيجار ديسمبر', recordedBy: 'seed' } });
  await prisma.doctorCommission.create({ data: { tenantId: tenant.id, branchId: branch.id, doctorId: drSara.id, appointmentId: appointment.id, amountSar: 20, status: 'EARNED', note: 'عمولة 10% من الكشف' } });
  const template = await prisma.campaignTemplate.create({
    data: { tenantId: tenant.id, name: 'تذكير متابعة 6 شهور', category: 'MARKETING', language: 'ar-SA', body: 'أهلاً {{name}}، مر 6 شهور على آخر زيارة — احجز متابعتك في عيادة النور.', metaApproved: true },
  });
  await prisma.campaign.create({
    data: { tenantId: tenant.id, branchId: branch.id, templateId: template.id, name: 'حملة متابعة 6 شهور — ديسمبر', status: 'DRAFT', segment: { create: { tenantId: tenant.id, city: 'الرياض' } } },
  });
  console.log(`seeded tenant=${tenant.slug} branch=${branch.id} patient=${patient.id} appointment=${appointment.id}`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
