import { z } from 'zod';

// Zod schemas — must match the Backend DTOs (google.dto.ts).
export const registerConnectionSchema = z.object({
  branchId: z.string().min(1),
  profileName: z.string().min(1).max(200),
  placeId: z.string().max(200).optional(),
  accountEmail: z.string().email().max(200).optional(),
  address: z.string().max(500).optional(),
  phone: z.string().max(50).optional(),
  hours: z.record(z.string(), z.string()).optional(),
});
export type RegisterConnectionForm = z.infer<typeof registerConnectionSchema>;

export const reviewSchema = z.object({
  branchId: z.string().min(1),
  reviewerName: z.string().min(1).max(200),
  rating: z.number().int().min(1).max(5),
  text: z.string().max(2000).optional(),
  reviewDate: z.string().datetime().optional(),
});
export type ReviewForm = z.infer<typeof reviewSchema>;

export const reviewReplySchema = z.object({
  reply: z.string().min(1).max(2000),
});
export type ReviewReplyForm = z.infer<typeof reviewReplySchema>;
