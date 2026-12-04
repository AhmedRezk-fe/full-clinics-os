import { z } from 'zod';

// DTOs — validation lives here (controller parses, service executes).
// These must match the frontend schemas in features/insurance/schemas/.
// nphies flow per the official IG (portal.nphies.sa): eligibility →
// prior authorization → claim → adjudication → remittance. The live
// provider is STUBBED (no credentials exist) — every live call is
// recorded as NOT_CONNECTED; the manual confirm path is the working one.

export const coverageDto = z.object({
  branchId: z.string(),
  patientId: z.string(),
  insurerName: z.string().min(1).max(200),
  insurerCode: z.string().min(1).max(50),
  policyNumber: z.string().min(1).max(100),
  memberId: z.string().max(100).optional(),
  validFrom: z.string().datetime().optional(),
  validTo: z.string().datetime().optional(),
  status: z.string().max(30).optional(),
});

export const eligibilityCreateDto = z.object({
  branchId: z.string(),
  patientId: z.string(),
  coverageId: z.string().optional(),
  visitId: z.string().optional(),
  purpose: z.enum(['VALIDATION', 'BENEFIT', 'DISCOVERY']).optional(),
  notes: z.string().max(1000).optional(),
});

export const eligibilityConfirmDto = z.object({
  status: z.enum(['ELIGIBLE', 'NOT_ELIGIBLE', 'ERROR', 'MANUAL']),
  responseRef: z.string().max(100).optional(),
  benefits: z.object({
    covered: z.array(z.string().max(200)).max(50).optional(),
    copaySar: z.number().int().min(0).optional(),
    exclusions: z.array(z.string().max(200)).max(50).optional(),
  }).optional(),
  copaySar: z.number().int().min(0).optional(),
  notes: z.string().max(1000).optional(),
});

export const priorAuthDto = z.object({
  branchId: z.string(),
  patientId: z.string(),
  visitId: z.string().optional(),
  coverageId: z.string().optional(),
  serviceDescription: z.string().min(1).max(500),
  notes: z.string().max(1000).optional(),
});

export const priorAuthDecideDto = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  authNumber: z.string().max(100).optional(),
  notes: z.string().max(1000).optional(),
});

export const claimCreateDto = z.object({
  branchId: z.string(),
  patientId: z.string(),
  visitId: z.string().optional(),
  invoiceId: z.string().optional(),
  coverageId: z.string().optional(),
  insurerName: z.string().min(1).max(200),
  insurerCode: z.string().min(1).max(50),
  // Coverage percent the insurer pays (0-100). Patient pays the rest.
  coveragePct: z.number().int().min(0).max(100),
  diagnosisCodes: z.array(z.string().max(20)).max(50).optional(),
  serviceCodes: z.array(z.string().max(20)).max(50).optional(),
  authorizationRef: z.string().max(100).optional(),
});

export const claimAdjudicateDto = z.object({
  status: z.enum(['APPROVED', 'PARTIALLY_APPROVED', 'REJECTED', 'PAID', 'APPEALED']),
  adjudicationNotes: z.string().max(2000).optional(),
  remittanceRef: z.string().max(100).optional(),
});
