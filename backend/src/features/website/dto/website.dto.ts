import { z } from 'zod';

// DTOs — validation lives here (controller parses, service executes).
// These must match the frontend schemas in features/website/schemas/.
export const pageKinds = ['HOME', 'ABOUT', 'DOCTORS', 'SERVICES', 'BRANCHES', 'BOOKING', 'OFFERS', 'FAQ', 'CONTACT', 'POLICY', 'CUSTOM'] as const;

export const createPageDto = z.object({
  slug: z.string().min(1).max(100), kind: z.enum(pageKinds).default('CUSTOM'), title: z.string().min(1).max(200),
  body: z.unknown(), seoTitle: z.string().max(200).optional(), seoDescription: z.string().max(500).optional(), seoKeywords: z.string().max(500).optional(),
});

export const updatePageDto = z.object({
  title: z.string().min(1).max(200).optional(), body: z.unknown().optional(),
  seoTitle: z.string().max(200).optional(), seoDescription: z.string().max(500).optional(), seoKeywords: z.string().max(500).optional(),
  published: z.boolean().optional(),
});

export const brandingDto = z.object({
  brandColor: z.string().max(20).optional(), logoUrl: z.string().url().max(500).optional(), customDomain: z.string().max(200).nullable().optional(),
});

export const publicBookingDto = z.object({
  branchId: z.string(), doctorId: z.string(), serviceId: z.string(),
  name: z.string().min(1).max(100), phone: z.string().min(6).max(20), startsAt: z.string(),
});
