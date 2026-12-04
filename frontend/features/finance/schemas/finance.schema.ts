import { z } from 'zod';

// Zod schemas — must match the Backend DTOs (finance.dto.ts).
export const EXPENSE_CATEGORIES = ['DOCTOR_SALARY', 'STAFF_SALARY', 'RENT', 'WEBSITE', 'SUBSCRIPTION', 'MARKETING', 'SUPPLIES', 'UTILITIES', 'OTHER'] as const;

export const manualIncomeFormSchema = z.object({
  branchId: z.string().min(1), category: z.string().min(1).max(100), amountSar: z.number().int().positive(),
  date: z.string().optional(), method: z.string().max(50).optional(), note: z.string().max(500).optional(),
});
export type ManualIncomeForm = z.infer<typeof manualIncomeFormSchema>;

export const expenseFormSchema = z.object({
  branchId: z.string().min(1), category: z.enum(EXPENSE_CATEGORIES), amountSar: z.number().int().positive(),
  date: z.string().optional(), method: z.string().max(50).optional(),
  attachmentRef: z.string().max(500).optional(), note: z.string().max(500).optional(),
});
export type ExpenseForm = z.infer<typeof expenseFormSchema>;

export const commissionFormSchema = z.object({
  branchId: z.string().min(1), doctorId: z.string().min(1),
  appointmentId: z.string().optional(), invoiceId: z.string().optional(),
  amountSar: z.number().int().positive(), note: z.string().max(500).optional(),
});
export type CommissionForm = z.infer<typeof commissionFormSchema>;
