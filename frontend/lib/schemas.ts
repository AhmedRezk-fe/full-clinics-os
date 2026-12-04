import { z } from 'zod';

// Zod schemas — must match the Backend DTOs (booking.controller.ts).
export const bookingFormSchema = z.object({
  branchId: z.string().min(1),
  doctorId: z.string().min(1),
  serviceId: z.string().min(1),
  patientId: z.string().min(1),
  startsAt: z.string().datetime(),
  sourceChannel: z.enum(['WHATSAPP', 'WEBSITE', 'INSTAGRAM', 'MESSENGER', 'TELEGRAM']).default('WEBSITE'),
});
export type BookingForm = z.infer<typeof bookingFormSchema>;

export const messageSchema = z.object({
  body: z.string().min(1).max(4000),
  sender: z.enum(['PATIENT', 'AI', 'STAFF', 'SYSTEM']).default('STAFF'),
});
