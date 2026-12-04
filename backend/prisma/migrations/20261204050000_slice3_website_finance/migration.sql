-- Slice 3: Clinic Website + PWA + Finance add-on.
-- NOT verified by running `prisma migrate dev` in the sandbox:
-- `prisma generate` cannot download engines here (TLS ECONNRESET) and
-- there is no PostgreSQL in the sandbox. Run
-- `npx prisma generate && npx prisma migrate dev` on a normal machine.
-- Hand-written from schema.prisma; enums + tables + indexes match it.
CREATE TYPE "PageKind" AS ENUM ('HOME','ABOUT','DOCTORS','SERVICES','BRANCHES','BOOKING','OFFERS','FAQ','CONTACT','POLICY','CUSTOM');
CREATE TYPE "IncomeSource" AS ENUM ('INVOICE','MANUAL');
CREATE TYPE "ExpenseCategory" AS ENUM ('DOCTOR_SALARY','STAFF_SALARY','RENT','WEBSITE','SUBSCRIPTION','MARKETING','SUPPLIES','UTILITIES','OTHER');
CREATE TYPE "CommissionStatus" AS ENUM ('EARNED','PAID');
ALTER TABLE "Tenant" ADD COLUMN "financeEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Tenant" ADD COLUMN "brandColor" TEXT;
ALTER TABLE "Tenant" ADD COLUMN "logoUrl" TEXT;
ALTER TABLE "Tenant" ADD COLUMN "customDomain" TEXT;
ALTER TABLE "User" ADD COLUMN "doctorId" TEXT;
CREATE TABLE "Page" ("id" TEXT NOT NULL, "tenantId" TEXT NOT NULL, "slug" TEXT NOT NULL, "kind" "PageKind" NOT NULL DEFAULT 'CUSTOM', "title" TEXT NOT NULL, "body" JSONB NOT NULL DEFAULT '[]', "seoTitle" TEXT, "seoDescription" TEXT, "seoKeywords" TEXT, "published" BOOLEAN NOT NULL DEFAULT false, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Page_pkey" PRIMARY KEY ("id"));
CREATE TABLE "IncomeEntry" ("id" TEXT NOT NULL, "tenantId" TEXT NOT NULL, "branchId" TEXT NOT NULL, "source" "IncomeSource" NOT NULL DEFAULT 'MANUAL', "invoiceId" TEXT, "category" TEXT NOT NULL, "amountSar" INTEGER NOT NULL, "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "method" TEXT, "note" TEXT, "recordedBy" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "IncomeEntry_pkey" PRIMARY KEY ("id"));
CREATE TABLE "Expense" ("id" TEXT NOT NULL, "tenantId" TEXT NOT NULL, "branchId" TEXT NOT NULL, "category" "ExpenseCategory" NOT NULL DEFAULT 'OTHER', "amountSar" INTEGER NOT NULL, "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "method" TEXT, "attachmentRef" TEXT, "note" TEXT, "recordedBy" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "Expense_pkey" PRIMARY KEY ("id"));
CREATE TABLE "DoctorCommission" ("id" TEXT NOT NULL, "tenantId" TEXT NOT NULL, "branchId" TEXT NOT NULL, "doctorId" TEXT NOT NULL, "appointmentId" TEXT, "invoiceId" TEXT, "amountSar" INTEGER NOT NULL, "status" "CommissionStatus" NOT NULL DEFAULT 'EARNED', "paidAt" TIMESTAMP(3), "note" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "DoctorCommission_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "Tenant_customDomain_key" ON "Tenant"("customDomain");
CREATE UNIQUE INDEX "Page_tenantId_slug_key" ON "Page"("tenantId", "slug");
CREATE INDEX "Page_tenantId_published_idx" ON "Page"("tenantId", "published");
CREATE INDEX "IncomeEntry_tenantId_branchId_idx" ON "IncomeEntry"("tenantId", "branchId");
CREATE INDEX "IncomeEntry_tenantId_date_idx" ON "IncomeEntry"("tenantId", "date");
CREATE INDEX "Expense_tenantId_branchId_idx" ON "Expense"("tenantId", "branchId");
CREATE INDEX "Expense_tenantId_date_idx" ON "Expense"("tenantId", "date");
CREATE INDEX "Expense_tenantId_category_idx" ON "Expense"("tenantId", "category");
CREATE INDEX "DoctorCommission_tenantId_doctorId_idx" ON "DoctorCommission"("tenantId", "doctorId");
CREATE INDEX "DoctorCommission_tenantId_branchId_idx" ON "DoctorCommission"("tenantId", "branchId");
ALTER TABLE "Page" ADD CONSTRAINT "Page_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "IncomeEntry" ADD CONSTRAINT "IncomeEntry_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "IncomeEntry" ADD CONSTRAINT "IncomeEntry_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "IncomeEntry" ADD CONSTRAINT "IncomeEntry_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DoctorCommission" ADD CONSTRAINT "DoctorCommission_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DoctorCommission" ADD CONSTRAINT "DoctorCommission_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DoctorCommission" ADD CONSTRAINT "DoctorCommission_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
