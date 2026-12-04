import { z } from 'zod';

// DTOs — validation lives here (controller parses, service executes).
// These must match the frontend schemas in features/qa/schemas/.

export const formDto = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  passMark: z.number().int().min(0).max(100).optional(),
  isDefault: z.boolean().optional(),
});

export const criterionDto = z.object({
  key: z.string().min(1).max(100),
  label: z.string().min(1).max(200),
  labelEn: z.string().max(200).optional(),
  kind: z.enum(['YES_NO', 'SCALE_1_5']),
  weight: z.number().int().min(1).max(10).optional(),
  isCritical: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export const evaluationCreateDto = z.object({
  branchId: z.string(),
  conversationId: z.string().optional(),
  subjectType: z.enum(['CONVERSATION', 'CALL']).optional(),
  subjectRef: z.string().max(200).optional(),
  formId: z.string().optional(),
});

export const evaluationAnswerDto = z.object({
  criterionId: z.string(),
  value: z.number().int().min(0).max(5).optional(),
  na: z.boolean().optional(),
  comment: z.string().max(1000).optional(),
});

export const evaluationUpdateDto = z.object({
  answers: z.array(evaluationAnswerDto).max(100).optional(),
  notes: z.string().max(2000).optional(),
  status: z.enum(['SUBMITTED', 'ACKNOWLEDGED', 'DISPUTED', 'RESOLVED', 'VOID']).optional(),
});

export const flagDto = z.object({
  branchId: z.string(),
  conversationId: z.string().optional(),
  category: z.enum(['SECURITY', 'HARASSMENT', 'RELIABILITY', 'UX', 'ESCALATION']),
  flag: z.string().min(1).max(200),
  detail: z.string().max(1000).optional(),
});

export const flagStatusDto = z.object({
  status: z.enum(['OPEN', 'CONFIRMED', 'DISMISSED']),
});

export const samplingDto = z.object({
  samplePercent: z.number().int().min(0).max(100),
  maxPerDay: z.number().int().min(1).max(200),
  channels: z.array(z.string().max(30)).max(10).optional(),
});
