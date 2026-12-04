import { z } from 'zod';

// DTOs — validation lives here (controller parses, service executes).
// These must match the frontend schemas in features/finance/schemas/.
const expenseCategories = ['DOCTOR_SALARY', 'STAFF_SALARY', 'RENT', 'WEBSITE', 'SUBSCRIPTION', 'MARKETING', 'SUPPLIES', 'UTILITIES', 'OTHER'] as const;

export const setEnabledDto = z.object({ enabled: z.boolean() });

export const manualIncomeDto = z.object({
  branchId: z.string(), category: z.string().min(1).max(100), amountSar: z.number().int().positive(),
  date: z.string().datetime().optional(), method: z.string().max(50).optional(), note: z.string().max(500).optional(),
});

export const expenseDto = z.object({
  branchId: z.string(), category: z.enum(expenseCategories), amountSar: z.number().int().positive(),
  date: z.string().datetime().optional(), method: z.string().max(50).optional(),
  attachmentRef: z.string().max(500).optional(), note: z.string().max(500).optional(),
});

export const commissionDto = z.object({
  branchId: z.string(), doctorId: z.string(), appointmentId: z.string().optional(), invoiceId: z.string().optional(),
  amountSar: z.number().int().positive(), note: z.string().max(500).optional(),
});
