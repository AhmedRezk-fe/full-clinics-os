import { z } from 'zod';

export const visitFormSchema = z.object({
  branchId: z.string().min(1),
  patientId: z.string().min(1),
  doctorId: z.string().min(1),
  appointmentId: z.string().optional(),
  subjective: z.string().max(5000).optional(),
  objective: z.string().max(5000).optional(),
  assessment: z.string().max(5000).optional(),
  plan: z.string().max(5000).optional(),
  vitals: z.object({
    bpSys: z.number().int().min(40).max(300).optional(),
    bpDia: z.number().int().min(20).max(200).optional(),
    hr: z.number().int().min(20).max(250).optional(),
    tempC: z.number().min(30).max(45).optional(),
    spo2: z.number().int().min(50).max(100).optional(),
    weightKg: z.number().positive().max(500).optional(),
    heightCm: z.number().positive().max(300).optional(),
  }).optional(),
});
export type VisitFormValues = z.infer<typeof visitFormSchema>;

export const allergyFormSchema = z.object({
  branchId: z.string().min(1),
  patientId: z.string().min(1),
  allergen: z.string().min(1).max(200),
  severity: z.enum(['MILD', 'MODERATE', 'SEVERE']).optional(),
  reaction: z.string().max(500).optional(),
  note: z.string().max(500).optional(),
});
export type AllergyFormValues = z.infer<typeof allergyFormSchema>;

export const medicationFormSchema = z.object({
  branchId: z.string().min(1),
  patientId: z.string().min(1),
  name: z.string().min(1).max(200),
  dose: z.string().max(100).optional(),
  frequency: z.string().max(100).optional(),
});
export type MedicationFormValues = z.infer<typeof medicationFormSchema>;

export const prescriptionFormSchema = z.object({
  branchId: z.string().min(1),
  patientId: z.string().min(1),
  doctorId: z.string().min(1),
  visitId: z.string().optional(),
  items: z.array(z.object({
    generic: z.string().min(1).max(200),
    ingredient: z.string().max(200).optional(),
    route: z.string().min(1).max(100),
    dose: z.string().min(1).max(100),
    frequency: z.string().min(1).max(100),
    durationDays: z.number().int().positive().max(365).optional(),
    quantity: z.number().int().positive().max(1000).optional(),
    instructions: z.string().max(500).optional(),
  })).min(1).max(20),
});
export type PrescriptionFormValues = z.infer<typeof prescriptionFormSchema>;

export const attachmentFormSchema = z.object({
  branchId: z.string().min(1),
  patientId: z.string().min(1),
  visitId: z.string().optional(),
  kind: z.enum(['LAB_RESULT', 'RADIOLOGY', 'PHOTO_BEFORE', 'PHOTO_AFTER', 'DOCUMENT']),
  fileRef: z.string().min(1).max(500),
  fileName: z.string().max(200).optional(),
  note: z.string().max(500).optional(),
});
export type AttachmentFormValues = z.infer<typeof attachmentFormSchema>;
