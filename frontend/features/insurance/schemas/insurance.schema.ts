import { z } from 'zod';

// Zod schemas — must match the Backend DTOs (insurance.dto.ts).
export const coverageSchema = z.object({
  branchId: z.string().min(1),
  patientId: z.string().min(1),
  insurerName: z.string().min(1).max(200),
  insurerCode: z.string().min(1).max(50),
  policyNumber: z.string().min(1).max(100),
  memberId: z.string().max(100).optional(),
  validFrom: z.string().datetime().optional(),
  validTo: z.string().datetime().optional(),
});
export type CoverageForm = z.infer<typeof coverageSchema>;

export const eligibilityConfirmSchema = z.object({
  status: z.enum(['ELIGIBLE', 'NOT_ELIGIBLE', 'ERROR', 'MANUAL']),
  responseRef: z.string().max(100).optional(),
  copaySar: z.number().int().min(0).optional(),
  notes: z.string().max(1000).optional(),
});
export type EligibilityConfirmForm = z.infer<typeof eligibilityConfirmSchema>;

export const claimSchema = z.object({
  branchId: z.string().min(1),
  patientId: z.string().min(1),
  invoiceId: z.string().optional(),
  coverageId: z.string().optional(),
  insurerName: z.string().min(1).max(200),
  insurerCode: z.string().min(1).max(50),
  coveragePct: z.number().int().min(0).max(100),
  diagnosisCodes: z.array(z.string().max(20)).max(50).optional(),
  serviceCodes: z.array(z.string().max(20)).max(50).optional(),
  authorizationRef: z.string().max(100).optional(),
});
export type ClaimForm = z.infer<typeof claimSchema>;

export const priorAuthDecideSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  authNumber: z.string().max(100).optional(),
  notes: z.string().max(1000).optional(),
});
export type PriorAuthDecideForm = z.infer<typeof priorAuthDecideSchema>;
