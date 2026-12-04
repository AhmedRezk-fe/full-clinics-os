import { z } from 'zod';

// DTOs — validation lives here (controller parses, service executes).
// These must match the frontend schemas in features/google/schemas/.
// Field names match schema.prisma exactly (GoogleConnection: profileName,
// placeId, accountEmail, address, phone, hours; GoogleReview: text,
// reviewDate). Google Business Profile: OAuth connect is PENDING_CONFIG
// until the clinic's Google Cloud project is wired (see service).
// Reserve with Google is READINESS only — booking runs through a
// Google-approved scheduling partner; CLADE never claims live Reserve.

export const connectDto = z.object({
  branchId: z.string(),
  redirectUrl: z.string().url().optional(),
});

export const registerConnectionDto = z.object({
  branchId: z.string(),
  profileName: z.string().min(1).max(200),
  placeId: z.string().max(200).optional(),
  accountEmail: z.string().email().max(200).optional(),
  address: z.string().max(500).optional(),
  phone: z.string().max(50).optional(),
  hours: z.record(z.string(), z.string()).optional(),
});

export const updateConnectionDto = z.object({
  profileName: z.string().min(1).max(200).optional(),
  placeId: z.string().max(200).optional(),
  accountEmail: z.string().email().max(200).optional(),
  address: z.string().max(500).optional(),
  phone: z.string().max(50).optional(),
  hours: z.record(z.string(), z.string()).optional(),
});

export const syncRunDto = z.object({
  branchId: z.string(),
  note: z.string().max(500).optional(),
});

export const reviewDto = z.object({
  branchId: z.string(),
  reviewerName: z.string().min(1).max(200),
  rating: z.number().int().min(1).max(5),
  text: z.string().max(2000).optional(),
  reviewDate: z.string().datetime().optional(),
});

export const reviewReplyDto = z.object({
  reply: z.string().min(1).max(2000),
});
