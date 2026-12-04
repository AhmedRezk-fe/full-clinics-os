-- Slice 4b: Specialty Templates + Telehealth
-- Hand-written from schema.prisma (same as slices 1-4a). Verified by the
-- slice4b E2E `migrate deploy` on real Postgres locally + in CI.
CREATE TYPE "AppointmentKind" AS ENUM ('IN_PERSON', 'TELEHEALTH');
CREATE TYPE "TemplateSpecialty" AS ENUM ('DENTAL', 'DERMATOLOGY', 'PHYSIOTHERAPY', 'PEDIATRICS', 'GENERAL');
CREATE TYPE "PlanStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'CANCELLED');

ALTER TABLE "Appointment" ADD COLUMN "kind" "AppointmentKind" NOT NULL DEFAULT 'IN_PERSON';
ALTER TABLE "Appointment" ADD COLUMN "meetingLink" TEXT;
ALTER TABLE "Appointment" ADD COLUMN "telehealthConsentAt" TIMESTAMP(3);

ALTER TABLE "Visit" ADD COLUMN "templateId" TEXT;

CREATE TABLE "SpecialtyTemplate" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "specialty" "TemplateSpecialty" NOT NULL,
    "schema" JSONB NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SpecialtyTemplate_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SpecialtyTemplate_tenantId_specialty_idx" ON "SpecialtyTemplate"("tenantId", "specialty");


CREATE TABLE "TreatmentPlan" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "doctorId" TEXT NOT NULL,
    "specialty" "TemplateSpecialty" NOT NULL,
    "diagnosis" TEXT,
    "goals" JSONB DEFAULT '[]',
    "sessionsPlanned" INTEGER NOT NULL DEFAULT 0,
    "sessionsDone" INTEGER NOT NULL DEFAULT 0,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "reevaluateAt" TIMESTAMP(3),
    "status" "PlanStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "TreatmentPlan_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "TreatmentPlan_tenantId_patientId_idx" ON "TreatmentPlan"("tenantId", "patientId");

CREATE TABLE "GrowthRecord" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "weightKg" DOUBLE PRECISION,
    "heightCm" DOUBLE PRECISION,
    "headCircCm" DOUBLE PRECISION,
    "vaccine" TEXT,
    "vaccineDate" TIMESTAMP(3),
    "note" TEXT,
    "recordedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GrowthRecord_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "GrowthRecord_tenantId_patientId_date_idx" ON "GrowthRecord"("tenantId", "patientId", "date");

ALTER TABLE "SpecialtyTemplate" ADD CONSTRAINT "SpecialtyTemplate_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TreatmentPlan" ADD CONSTRAINT "TreatmentPlan_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TreatmentPlan" ADD CONSTRAINT "TreatmentPlan_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TreatmentPlan" ADD CONSTRAINT "TreatmentPlan_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TreatmentPlan" ADD CONSTRAINT "TreatmentPlan_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GrowthRecord" ADD CONSTRAINT "GrowthRecord_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GrowthRecord" ADD CONSTRAINT "GrowthRecord_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GrowthRecord" ADD CONSTRAINT "GrowthRecord_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
