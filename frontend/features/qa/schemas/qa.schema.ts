import { z } from 'zod';

// Zod schemas — must match the Backend DTOs (qa.dto.ts).
export const evaluationAnswerSchema = z.object({
  criterionId: z.string().min(1),
  value: z.number().int().min(0).max(5).optional(),
  na: z.boolean().optional(),
  comment: z.string().max(1000).optional(),
});

export const evaluationUpdateSchema = z.object({
  answers: z.array(evaluationAnswerSchema).max(100).optional(),
  notes: z.string().max(2000).optional(),
  status: z.enum(['SUBMITTED', 'ACKNOWLEDGED', 'DISPUTED', 'RESOLVED', 'VOID']).optional(),
});
export type EvaluationUpdateForm = z.infer<typeof evaluationUpdateSchema>;

export const flagSchema = z.object({
  branchId: z.string().min(1),
  conversationId: z.string().optional(),
  category: z.enum(['SECURITY', 'HARASSMENT', 'RELIABILITY', 'UX', 'ESCALATION']),
  flag: z.string().min(1).max(200),
  detail: z.string().max(1000).optional(),
});
export type FlagForm = z.infer<typeof flagSchema>;

export const samplingSchema = z.object({
  samplePercent: z.number().int().min(0).max(100),
  maxPerDay: z.number().int().min(1).max(200),
  channels: z.array(z.string().max(30)).max(10).optional(),
});
export type SamplingForm = z.infer<typeof samplingSchema>;
