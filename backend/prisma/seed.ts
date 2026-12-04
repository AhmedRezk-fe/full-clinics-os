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
  console.log(`seeded tenant=${tenant.slug} branch=${branch.id}`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
