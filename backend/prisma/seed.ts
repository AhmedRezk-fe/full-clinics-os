// Demo seed — 1 Riyadh dental clinic, 2 doctors, 3 services, 1 branch.
// Run: npx prisma db seed  (see package.json "prisma": { "seed": ... }).
// NEVER run against production; seed data is demo-only.
//
// Polish slice (4 Dec): the seed is IDEMPOTENT — re-running it never
// duplicates demo data (upsert / find-first-then-create everywhere).
// Demo login: owner@demo.clinic / tenant demo-dental-riyadh.
// Dates are RELATIVE to today (appointment today 10:00 + tomorrow 11:00),
// so today's bookings list is never empty by default.
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function atToday(hour: number, minute = 0): Date {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d;
}
function atDayOffset(days: number, hour: number, minute = 0): Date {
  const d = atToday(hour, minute);
  d.setDate(d.getDate() + days);
  return d;
}

async function main() {
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'demo-dental-riyadh' },
    update: { financeEnabled: true, brandColor: '#0B5FFF' },
    create: { slug: 'demo-dental-riyadh', name: 'عيادة النور لطب الأسنان — تجريبي', locale: 'ar-SA', financeEnabled: true, brandColor: '#0B5FFF' },
  });

  // Branch / doctors / services — one row each, found by name before create.
  let branch = await prisma.branch.findFirst({ where: { tenantId: tenant.id, name: 'فرع الرياض — العليا' } });
  if (!branch) branch = await prisma.branch.create({ data: { tenantId: tenant.id, name: 'فرع الرياض — العليا', city: 'الرياض' } });
  let drSara = await prisma.doctor.findFirst({ where: { tenantId: tenant.id, name: 'د. سارة أحمد' } });
  if (!drSara) drSara = await prisma.doctor.create({ data: { tenantId: tenant.id, branchId: branch.id, name: 'د. سارة أحمد', specialty: 'طب أسنان عام' } });
  let drOmar = await prisma.doctor.findFirst({ where: { tenantId: tenant.id, name: 'د. عمر خالد' } });
  if (!drOmar) drOmar = await prisma.doctor.create({ data: { tenantId: tenant.id, branchId: branch.id, name: 'د. عمر خالد', specialty: 'تقويم أسنان' } });
  const serviceDefs = [
    { doctorId: drSara.id, name: 'كشف عام', durationMin: 30, priceSar: 200 },
    { doctorId: drSara.id, name: 'تنظيف أسنان', durationMin: 45, priceSar: 250 },
    { doctorId: drOmar.id, name: 'تقويم — جلسة متابعة', durationMin: 30, priceSar: 300 },
  ];
  for (const s of serviceDefs) {
    const exists = await prisma.service.findFirst({ where: { tenantId: tenant.id, name: s.name } });
    if (!exists) await prisma.service.create({ data: { tenantId: tenant.id, branchId: branch.id, ...s } });
  }
  const service = await prisma.service.findFirst({ where: { tenantId: tenant.id, name: 'كشف عام' } });

  // Demo OWNER user — login works in the demo (owner@demo.clinic).
  await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant.id, email: 'owner@demo.clinic' } },
    update: { name: 'مدير العيادة', role: 'OWNER', branchId: branch.id },
    create: { tenantId: tenant.id, branchId: branch.id, email: 'owner@demo.clinic', name: 'مدير العيادة', role: 'OWNER', provider: 'email' },
  });

  // Slice 2 demo: one consented patient, appointments, one issued invoice,
  // one approved campaign template + draft recall campaign.
  let patient = await prisma.patient.findFirst({ where: { tenantId: tenant.id, phone: '+966500000001' } });
  if (!patient) {
    patient = await prisma.patient.create({
      data: { tenantId: tenant.id, branchId: branch.id, name: 'مريض تجريبي', phone: '+966500000001', locale: 'ar-SA', city: 'الرياض', marketingConsent: true, lastVisitAt: new Date('2026-11-15T10:00:00Z') },
    });
  }
  let appointment = await prisma.appointment.findFirst({ where: { tenantId: tenant.id, patientId: patient.id, status: 'DOCTOR_ACCEPTED' } });
  if (!appointment) {
    appointment = await prisma.appointment.create({
      data: { tenantId: tenant.id, branchId: branch.id, doctorId: drSara.id, serviceId: service!.id, patientId: patient.id, startsAt: atToday(10), endsAt: atToday(10, 30), status: 'DOCTOR_ACCEPTED', sourceChannel: 'WHATSAPP' },
    });
  }
  const tomorrow = await prisma.appointment.findFirst({ where: { tenantId: tenant.id, patientId: patient.id, status: 'PENDING' } });
  if (!tomorrow) {
    await prisma.appointment.create({
      data: { tenantId: tenant.id, branchId: branch.id, doctorId: drOmar.id, serviceId: service!.id, patientId: patient.id, startsAt: atDayOffset(1, 11), endsAt: atDayOffset(1, 11, 30), status: 'PENDING', sourceChannel: 'WEBSITE' },
    });
  }
  const invoiceCount = await prisma.invoice.count({ where: { tenantId: tenant.id, number: 'INV-RUH-0001' } });
  if (invoiceCount === 0) {
    await prisma.invoice.create({
      data: {
        tenantId: tenant.id, branchId: branch.id, appointmentId: appointment.id, patientId: patient.id,
        number: 'INV-RUH-0001', subtotalSar: 200, vatSar: 30, totalSar: 230, status: 'ISSUED',
        sellerName: 'عيادة النور لطب الأسنان', sellerVatNumber: '300000000000003', buyerName: patient.name, issuedAt: new Date(),
        zatcaQr: 'PENDING_ZATCA_CLEARANCE',
        lines: { create: [{ tenantId: tenant.id, description: 'كشف عام', quantity: 1, unitPriceSar: 200, amountSar: 200 }] },
      },
    });
  }

  // Slice 3 demo: finance add-on ON for the demo clinic, one published
  // home page, one manual income row + one expense + one earned commission.
  const pageCount = await prisma.page.count({ where: { tenantId: tenant.id, slug: 'home' } });
  if (pageCount === 0) {
    await prisma.page.create({
      data: {
        tenantId: tenant.id, slug: 'home', kind: 'HOME', title: 'عيادة النور لطب الأسنان', published: true,
        body: [{ type: 'hero', title: 'عيادة النور لطب الأسنان', subtitle: 'احجز موعدك أونلاين — في دقيقة' }],
        seoTitle: 'عيادة النور لطب الأسنان — الرياض', seoDescription: 'حجز أونلاين، دكاترة أسنان، تقويم وتنظيف — فرع العليا، الرياض.', seoKeywords: 'عيادة أسنان الرياض، حجز أسنان، تقويم',
      },
    });
  }
  if ((await prisma.incomeEntry.count({ where: { tenantId: tenant.id, category: 'products' } })) === 0) {
    await prisma.incomeEntry.create({ data: { tenantId: tenant.id, branchId: branch.id, source: 'MANUAL', category: 'products', amountSar: 150, date: new Date('2026-12-02T10:00:00Z'), method: 'CASH', note: 'بيع منتجات عناية', recordedBy: 'seed' } });
  }
  if ((await prisma.expense.count({ where: { tenantId: tenant.id, category: 'RENT' } })) === 0) {
    await prisma.expense.create({ data: { tenantId: tenant.id, branchId: branch.id, category: 'RENT', amountSar: 8000, date: new Date('2026-12-01T10:00:00Z'), method: 'TRANSFER', note: 'إيجار ديسمبر', recordedBy: 'seed' } });
  }
  if ((await prisma.doctorCommission.count({ where: { tenantId: tenant.id, doctorId: drSara.id } })) === 0) {
    await prisma.doctorCommission.create({ data: { tenantId: tenant.id, branchId: branch.id, doctorId: drSara.id, appointmentId: appointment.id, amountSar: 20, status: 'EARNED', note: 'عمولة 10% من الكشف' } });
  }
  let template = await prisma.campaignTemplate.findFirst({ where: { tenantId: tenant.id, name: 'تذكير متابعة 6 شهور' } });
  if (!template) {
    template = await prisma.campaignTemplate.create({
      data: { tenantId: tenant.id, name: 'تذكير متابعة 6 شهور', category: 'MARKETING', language: 'ar-SA', body: 'أهلاً {{name}}، مر 6 شهور على آخر زيارة — احجز متابعتك في عيادة النور.', metaApproved: true },
    });
  }
  if ((await prisma.campaign.count({ where: { tenantId: tenant.id, name: 'حملة متابعة 6 شهور — ديسمبر' } })) === 0) {
    await prisma.campaign.create({
      data: { tenantId: tenant.id, branchId: branch.id, templateId: template.id, name: 'حملة متابعة 6 شهور — ديسمبر', status: 'DRAFT', segment: { create: { tenantId: tenant.id, city: 'الرياض' } } },
    });
  }

  // Polish slice demo: 2 conversations with messages (inbox is not empty),
  // 2 visits (one SIGNED with prescription + attachment, one DRAFT).
  if ((await prisma.conversation.count({ where: { tenantId: tenant.id } })) === 0) {
    const conv1 = await prisma.conversation.create({
      data: { tenantId: tenant.id, branchId: branch.id, patientId: patient.id, channel: 'WHATSAPP', aiMode: 'AI_ACTIVE', status: 'OPEN', lastMessageAt: new Date() },
    });
    await prisma.message.createMany({
      data: [
        { tenantId: tenant.id, conversationId: conv1.id, sender: 'PATIENT', senderName: patient.name, body: 'السلام عليكم، كم سعر التقويم؟', status: 'SENT' },
        { tenantId: tenant.id, conversationId: conv1.id, sender: 'AI', senderName: 'سارة — الاستقبال الذكي', body: 'وعليكم السلام، جلسة متابعة التقويم 300 ر.س — تحب أحجز لك مع د. عمر خالد؟', cardType: 'doctor', status: 'SENT' },
        { tenantId: tenant.id, conversationId: conv1.id, sender: 'PATIENT', senderName: patient.name, body: 'تمام، احجز لي بكرة الساعة 11', status: 'SENT' },
      ],
    });
    const conv2 = await prisma.conversation.create({
      data: { tenantId: tenant.id, branchId: branch.id, patientId: patient.id, channel: 'WEBSITE', aiMode: 'HUMAN_TAKEOVER', status: 'OPEN', lastMessageAt: new Date() },
    });
    await prisma.message.createMany({
      data: [
        { tenantId: tenant.id, conversationId: conv2.id, sender: 'PATIENT', senderName: patient.name, body: 'عايز أحجز كشف عام النهاردة', status: 'SENT' },
        { tenantId: tenant.id, conversationId: conv2.id, sender: 'STAFF', senderName: 'أحمد — الاستقبال', body: 'تمام، حجزت لك النهاردة الساعة 10 مع د. سارة أحمد — كشف عام 200 ر.س', cardType: 'calendar', status: 'SENT' },
      ],
    });
  }
  if ((await prisma.visit.count({ where: { tenantId: tenant.id, patientId: patient.id } })) === 0) {
    const signed = await prisma.visit.create({
      data: {
        tenantId: tenant.id, branchId: branch.id, patientId: patient.id, doctorId: drSara.id, appointmentId: appointment.id,
        status: 'SIGNED', subjective: 'ألم في الضرس العلوي الأيمن من يومين', objective: 'تسوس في الضرس 16، لا يوجد تورم',
        assessment: 'تسوس عميق — يحتاج حشوة', plan: 'حشوة تجميلية في الجلسة الجاية + متابعة بعد أسبوعين',
        vitals: { bpSys: 120, bpDia: 80, hr: 72, tempC: 36.6, weightKg: 70, heightCm: 175 },
        diagnoses: [{ icd10: 'K02.9', label: 'تسوس الأسنان' }],
        signedBy: 'د. سارة أحمد', signedAt: new Date(),
      },
    });
    await prisma.prescription.create({
      data: {
        tenantId: tenant.id, branchId: branch.id, patientId: patient.id, doctorId: drSara.id, visitId: signed.id,
        items: [{ generic: 'Amoxicillin', ingredient: 'Amoxicillin 500mg', route: 'oral', dose: '500mg', frequency: '3 times daily', durationDays: 5, quantity: 15, instructions: 'بعد الأكل' }],
        status: 'ISSUED', wasfatyReady: true, code: 'RX-DEMO01',
      },
    });
    await prisma.attachment.create({
      data: { tenantId: tenant.id, branchId: branch.id, patientId: patient.id, visitId: signed.id, kind: 'RADIOLOGY', fileRef: 'demo/xray-16.png', fileName: 'أشعة الضرس 16.png', mimeType: 'image/png', note: 'أشعة قبل العلاج', uploadedBy: 'د. سارة أحمد' },
    });
    await prisma.visit.create({
      data: {
        tenantId: tenant.id, branchId: branch.id, patientId: patient.id, doctorId: drOmar.id,
        status: 'DRAFT', subjective: 'متابعة تقويم — شد الأسلاك', objective: 'التقويم في مكانه، لا يوجد التهاب',
        assessment: 'تقدم جيد في التقويم', plan: 'جلسة شد بعد شهر',
        diagnoses: [{ icd10: 'K07.0', label: 'تشوهات الفك' }],
      },
    });
  }
  console.log(`seeded tenant=${tenant.slug} branch=${branch.id} patient=${patient.id} appointment=${appointment.id} demo-login=owner@demo.clinic`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
