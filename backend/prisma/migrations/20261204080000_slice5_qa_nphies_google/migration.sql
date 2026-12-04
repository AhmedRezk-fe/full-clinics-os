-- Slice 5: Quality (QA) + Insurance (nphies) + Google (GBP sync + Reserve readiness)
-- Hand-written from schema.prisma (same as slices 1-4b). Verified by the
-- slice5 E2E `migrate deploy` on real Postgres locally + in CI.
-- Live nphies / GBP API calls are NOT wired (no credentials exist):
-- providerStatus stays NOT_CONNECTED and the manual flows are the
-- working paths. NEVER fake a live response.
-- Slice 5 also needs the branch's published address + phone for the
-- Google NAP (name/address/phone) consistency check.
ALTER TABLE "Branch" ADD COLUMN "address" TEXT;
ALTER TABLE "Branch" ADD COLUMN "phone" TEXT;

CREATE TYPE "QaCriterionKind" AS ENUM ('YES_NO', 'SCALE_1_5');
CREATE TYPE "QaEvaluationStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'ACKNOWLEDGED', 'DISPUTED', 'RESOLVED', 'VOID');
CREATE TYPE "QaSubjectType" AS ENUM ('CONVERSATION', 'CALL');
CREATE TYPE "QaFlagCategory" AS ENUM ('SECURITY', 'HARASSMENT', 'RELIABILITY', 'UX', 'ESCALATION');
CREATE TYPE "QaFlagStatus" AS ENUM ('OPEN', 'CONFIRMED', 'DISMISSED');
CREATE TYPE "EligibilityPurpose" AS ENUM ('VALIDATION', 'BENEFIT', 'DISCOVERY');
CREATE TYPE "EligibilityStatus" AS ENUM ('PENDING', 'ELIGIBLE', 'NOT_ELIGIBLE', 'ERROR', 'MANUAL');
CREATE TYPE "AuthStatus" AS ENUM ('DRAFT', 'REQUESTED', 'APPROVED', 'REJECTED', 'EXPIRED');
CREATE TYPE "ClaimStatus" AS ENUM ('DRAFT', 'READY', 'SUBMITTED', 'ACKNOWLEDGED', 'APPROVED', 'PARTIALLY_APPROVED', 'REJECTED', 'PAID', 'APPEALED');
CREATE TYPE "GoogleConnectionStatus" AS ENUM ('DISCONNECTED', 'CONNECTED_MANUAL', 'ERROR');
CREATE TYPE "GoogleSyncStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED', 'NOT_CONNECTED');

CREATE TABLE "QaForm" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "passMark" INTEGER NOT NULL DEFAULT 80,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "QaForm_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "QaForm_tenantId_idx" ON "QaForm"("tenantId");

CREATE TABLE "QaCriterion" (
    "id" TEXT NOT NULL,
    "formId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "labelEn" TEXT,
    "kind" "QaCriterionKind" NOT NULL,
    "weight" INTEGER NOT NULL DEFAULT 1,
    "isCritical" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "QaCriterion_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "QaCriterion_formId_idx" ON "QaCriterion"("formId");

CREATE TABLE "QaEvaluation" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "conversationId" TEXT,
    "subjectType" "QaSubjectType" NOT NULL DEFAULT 'CONVERSATION',
    "subjectRef" TEXT,
    "formId" TEXT NOT NULL,
    "evaluatorEmail" TEXT NOT NULL,
    "status" "QaEvaluationStatus" NOT NULL DEFAULT 'DRAFT',
    "scorePct" DOUBLE PRECISION,
    "passed" BOOLEAN,
    "autoFailed" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "submittedAt" TIMESTAMP(3),
    CONSTRAINT "QaEvaluation_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "QaEvaluation_tenantId_branchId_status_idx" ON "QaEvaluation"("tenantId", "branchId", "status");
CREATE INDEX "QaEvaluation_tenantId_conversationId_idx" ON "QaEvaluation"("tenantId", "conversationId");

CREATE TABLE "QaAnswer" (
    "id" TEXT NOT NULL,
    "evaluationId" TEXT NOT NULL,
    "criterionId" TEXT NOT NULL,
    "value" INTEGER,
    "na" BOOLEAN NOT NULL DEFAULT false,
    "comment" TEXT,
    CONSTRAINT "QaAnswer_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "QaAnswer_evaluationId_criterionId_key" UNIQUE ("evaluationId", "criterionId")
);

CREATE TABLE "QaFlag" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "conversationId" TEXT,
    "category" "QaFlagCategory" NOT NULL,
    "flag" TEXT NOT NULL,
    "detail" TEXT,
    "source" TEXT NOT NULL DEFAULT 'AI_SUGGESTED',
    "status" "QaFlagStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "QaFlag_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "QaFlag_tenantId_branchId_status_idx" ON "QaFlag"("tenantId", "branchId", "status");

CREATE TABLE "QaSamplingRule" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "samplePercent" INTEGER NOT NULL DEFAULT 10,
    "maxPerDay" INTEGER NOT NULL DEFAULT 20,
    "channels" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "QaSamplingRule_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "QaSamplingRule_tenantId_key" UNIQUE ("tenantId")
);

CREATE TABLE "PatientCoverage" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "insurerName" TEXT NOT NULL,
    "insurerCode" TEXT NOT NULL,
    "policyNumber" TEXT NOT NULL,
    "memberId" TEXT,
    "validFrom" TIMESTAMP(3),
    "validTo" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PatientCoverage_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PatientCoverage_tenantId_patientId_idx" ON "PatientCoverage"("tenantId", "patientId");

CREATE TABLE "EligibilityCheck" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "coverageId" TEXT,
    "visitId" TEXT,
    "purpose" "EligibilityPurpose" NOT NULL DEFAULT 'VALIDATION',
    "status" "EligibilityStatus" NOT NULL DEFAULT 'PENDING',
    "providerStatus" TEXT NOT NULL DEFAULT 'NOT_CONNECTED',
    "responseRef" TEXT,
    "benefits" JSONB,
    "copaySar" INTEGER,
    "checkedBy" TEXT,
    "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EligibilityCheck_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "EligibilityCheck_tenantId_patientId_idx" ON "EligibilityCheck"("tenantId", "patientId");

CREATE TABLE "PriorAuthorization" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "visitId" TEXT,
    "coverageId" TEXT,
    "serviceDescription" TEXT NOT NULL,
    "status" "AuthStatus" NOT NULL DEFAULT 'DRAFT',
    "authNumber" TEXT,
    "requestedAt" TIMESTAMP(3),
    "decidedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PriorAuthorization_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PriorAuthorization_tenantId_patientId_idx" ON "PriorAuthorization"("tenantId", "patientId");

CREATE TABLE "InsuranceClaim" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "visitId" TEXT,
    "invoiceId" TEXT,
    "coverageId" TEXT,
    "claimNumber" TEXT NOT NULL,
    "insurerName" TEXT NOT NULL,
    "insurerCode" TEXT NOT NULL,
    "status" "ClaimStatus" NOT NULL DEFAULT 'DRAFT',
    "totalSar" INTEGER NOT NULL,
    "insurerShareSar" INTEGER NOT NULL,
    "patientShareSar" INTEGER NOT NULL,
    "diagnosisCodes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "serviceCodes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "authorizationRef" TEXT,
    "providerStatus" TEXT NOT NULL DEFAULT 'NOT_CONNECTED',
    "submittedAt" TIMESTAMP(3),
    "adjudicationNotes" TEXT,
    "remittanceRef" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "InsuranceClaim_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "InsuranceClaim_tenantId_claimNumber_key" UNIQUE ("tenantId", "claimNumber")
);
CREATE INDEX "InsuranceClaim_tenantId_branchId_status_idx" ON "InsuranceClaim"("tenantId", "branchId", "status");

CREATE TABLE "GoogleConnection" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "status" "GoogleConnectionStatus" NOT NULL DEFAULT 'DISCONNECTED',
    "profileName" TEXT,
    "placeId" TEXT,
    "accountEmail" TEXT,
    "address" TEXT,
    "phone" TEXT,
    "hours" JSONB,
    "connectedAt" TIMESTAMP(3),
    "lastSyncAt" TIMESTAMP(3),
    "lastSyncError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "GoogleConnection_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "GoogleConnection_tenantId_branchId_key" UNIQUE ("tenantId", "branchId")
);

CREATE TABLE "GoogleSyncRun" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "connectionId" TEXT NOT NULL,
    "status" "GoogleSyncStatus" NOT NULL DEFAULT 'NOT_CONNECTED',
    "fieldResults" JSONB,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GoogleSyncRun_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "GoogleSyncRun_tenantId_branchId_idx" ON "GoogleSyncRun"("tenantId", "branchId");

CREATE TABLE "GoogleReview" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "connectionId" TEXT,
    "reviewerName" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "text" TEXT,
    "reviewDate" TIMESTAMP(3),
    "replyDraft" TEXT,
    "repliedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GoogleReview_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "GoogleReview_tenantId_branchId_idx" ON "GoogleReview"("tenantId", "branchId");

ALTER TABLE "QaForm" ADD CONSTRAINT "QaForm_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "QaCriterion" ADD CONSTRAINT "QaCriterion_formId_fkey" FOREIGN KEY ("formId") REFERENCES "QaForm"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "QaEvaluation" ADD CONSTRAINT "QaEvaluation_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "QaEvaluation" ADD CONSTRAINT "QaEvaluation_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "QaEvaluation" ADD CONSTRAINT "QaEvaluation_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "QaEvaluation" ADD CONSTRAINT "QaEvaluation_formId_fkey" FOREIGN KEY ("formId") REFERENCES "QaForm"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "QaAnswer" ADD CONSTRAINT "QaAnswer_evaluationId_fkey" FOREIGN KEY ("evaluationId") REFERENCES "QaEvaluation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "QaAnswer" ADD CONSTRAINT "QaAnswer_criterionId_fkey" FOREIGN KEY ("criterionId") REFERENCES "QaCriterion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "QaFlag" ADD CONSTRAINT "QaFlag_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "QaFlag" ADD CONSTRAINT "QaFlag_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "QaFlag" ADD CONSTRAINT "QaFlag_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "QaSamplingRule" ADD CONSTRAINT "QaSamplingRule_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PatientCoverage" ADD CONSTRAINT "PatientCoverage_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PatientCoverage" ADD CONSTRAINT "PatientCoverage_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PatientCoverage" ADD CONSTRAINT "PatientCoverage_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EligibilityCheck" ADD CONSTRAINT "EligibilityCheck_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EligibilityCheck" ADD CONSTRAINT "EligibilityCheck_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EligibilityCheck" ADD CONSTRAINT "EligibilityCheck_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EligibilityCheck" ADD CONSTRAINT "EligibilityCheck_coverageId_fkey" FOREIGN KEY ("coverageId") REFERENCES "PatientCoverage"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "EligibilityCheck" ADD CONSTRAINT "EligibilityCheck_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "Visit"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PriorAuthorization" ADD CONSTRAINT "PriorAuthorization_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PriorAuthorization" ADD CONSTRAINT "PriorAuthorization_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PriorAuthorization" ADD CONSTRAINT "PriorAuthorization_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PriorAuthorization" ADD CONSTRAINT "PriorAuthorization_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "Visit"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PriorAuthorization" ADD CONSTRAINT "PriorAuthorization_coverageId_fkey" FOREIGN KEY ("coverageId") REFERENCES "PatientCoverage"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "InsuranceClaim" ADD CONSTRAINT "InsuranceClaim_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "InsuranceClaim" ADD CONSTRAINT "InsuranceClaim_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "InsuranceClaim" ADD CONSTRAINT "InsuranceClaim_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "InsuranceClaim" ADD CONSTRAINT "InsuranceClaim_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "Visit"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "InsuranceClaim" ADD CONSTRAINT "InsuranceClaim_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "InsuranceClaim" ADD CONSTRAINT "InsuranceClaim_coverageId_fkey" FOREIGN KEY ("coverageId") REFERENCES "PatientCoverage"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "GoogleConnection" ADD CONSTRAINT "GoogleConnection_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GoogleConnection" ADD CONSTRAINT "GoogleConnection_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GoogleSyncRun" ADD CONSTRAINT "GoogleSyncRun_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GoogleSyncRun" ADD CONSTRAINT "GoogleSyncRun_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GoogleSyncRun" ADD CONSTRAINT "GoogleSyncRun_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "GoogleConnection"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GoogleReview" ADD CONSTRAINT "GoogleReview_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GoogleReview" ADD CONSTRAINT "GoogleReview_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GoogleReview" ADD CONSTRAINT "GoogleReview_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "GoogleConnection"("id") ON DELETE SET NULL ON UPDATE CASCADE;
