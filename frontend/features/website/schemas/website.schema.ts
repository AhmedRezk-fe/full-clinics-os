import { z } from 'zod';
import { datetimeLocalSchema } from '@/lib/schemas';

// Zod schemas — must match the Backend DTOs (website.dto.ts).
// datetime-local yields "YYYY-MM-DDTHH:mm" — normalised to ISO on submit.
export const publicBookingFormSchema = z.object({
  branchId: z.string().min(1),
  doctorId: z.string().min(1),
  serviceId: z.string().min(1),
  name: z.string().min(1).max(100),
  phone: z.string().min(6).max(20),
  startsAt: datetimeLocalSchema,
});
export type PublicBookingForm = z.infer<typeof publicBookingFormSchema>;
