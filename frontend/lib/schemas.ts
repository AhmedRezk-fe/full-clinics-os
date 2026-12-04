import { z } from 'zod';

// Zod schemas — must match the Backend DTOs (booking.controller.ts).
// Audit fix: datetime-local inputs yield "YYYY-MM-DDTHH:mm" (no seconds,
// no offset), which z.string().datetime() REJECTS — the new-booking form
// could never submit. Accept that shape and normalise it to an ISO string
// in the page submit handler (append ':00', then new Date(...).toISOString()).
export const datetimeLocalSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/, 'booking.invalid_time');
export function normalizeDatetimeLocal(value: string): string {
  const withSeconds = /:\d{2}$/.test(value) ? value : `${value}:00`;
  return new Date(withSeconds).toISOString();
}
export const bookingFormSchema = z.object({
  branchId: z.string().min(1),
  doctorId: z.string().min(1),
  serviceId: z.string().min(1),
  patientId: z.string().min(1),
  startsAt: datetimeLocalSchema,
  sourceChannel: z.enum(['WHATSAPP', 'WEBSITE', 'INSTAGRAM', 'MESSENGER', 'TELEGRAM']).default('WEBSITE'),
  kind: z.enum(['IN_PERSON', 'TELEHEALTH']).default('IN_PERSON'),
  meetingLink: z.string().url().max(500).optional(),
}).superRefine((v, ctx) => {
  // Slice 4b (Telehealth): video consultation needs a meeting link.
  if (v.kind === 'TELEHEALTH' && !v.meetingLink) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['meetingLink'], message: 'telehealth requires a meeting link' });
  }
});
export type BookingForm = z.infer<typeof bookingFormSchema>;

export const messageSchema = z.object({
  body: z.string().min(1).max(4000),
  sender: z.enum(['PATIENT', 'AI', 'STAFF', 'SYSTEM']).default('STAFF'),
});

// Zod schemas — must match the Backend DTOs (billing.controller.ts / campaigns.controller.ts).
export const invoiceLineSchema = z.object({
  description: z.string().min(1).max(300),
  quantity: z.number().int().min(1).default(1),
  unitPriceSar: z.number().int().min(0),
});
export const invoiceFormSchema = z.object({
  branchId: z.string().min(1), patientId: z.string().min(1), appointmentId: z.string().optional(),
  sellerName: z.string().min(1), sellerVatNumber: z.string().optional(), buyerName: z.string().optional(),
  notes: z.string().max(500).optional(), lines: z.array(invoiceLineSchema).min(1),
});
export type InvoiceForm = z.infer<typeof invoiceFormSchema>;

export const paymentPartSchema = z.object({
  method: z.enum(['CASH', 'MADA', 'VISA', 'MASTERCARD', 'APPLE_PAY', 'STC_PAY']),
  amountSar: z.number().int().positive(),
});
export const payInvoiceSchema = z.object({ payments: z.array(paymentPartSchema).min(1) });

export const refundSchema = z.object({
  amountSar: z.number().int().positive(),
  reason: z.string().min(1).max(300),
});

export const campaignTemplateSchema = z.object({
  name: z.string().min(1),
  category: z.enum(['MARKETING', 'UTILITY']).default('MARKETING'),
  language: z.string().default('ar-SA'),
  body: z.string().min(1).max(2000),
});
export const campaignFormSchema = z.object({
  branchId: z.string().min(1), templateId: z.string().min(1), name: z.string().min(1),
  scheduledAt: z.string().datetime().optional(),
  segment: z.object({
    specialty: z.string().optional(), doctorId: z.string().optional(), serviceId: z.string().optional(),
    city: z.string().optional(), language: z.string().optional(),
    lastVisitFrom: z.string().datetime().optional(), lastVisitTo: z.string().datetime().optional(),
  }).optional(),
});
export type CampaignForm = z.infer<typeof campaignFormSchema>;
