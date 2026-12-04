import { z } from 'zod';

// DTOs — validation lives here (controller parses, service executes).
// These must match the frontend schemas in features/emr/schemas/.

const vitalsDto = z
  .object({
    bpSys: z.number().int().min(40).max(300).optional(),
    bpDia: z.number().int().min(20).max(200).optional(),
    hr: z.number().int().min(20).max(250).optional(),
    tempC: z.number().min(30).max(45).optional(),
    spo2: z.number().int().min(50).max(100).optional(),
    weightKg: z.number().positive().max(500).optional(),
    heightCm: z.number().positive().max(300).optional(),
  })
  .optional();

const diagnosisDto = z.object({ icd10: z.string().max(20).optional(), label: z.string().min(1).max(200) });
const visitMedicationDto = z.object({ name: z.string().min(1).max(200), dose: z.string().max(100).optional(), frequency: z.string().max(100).optional() });

export const visitDto = z.object({
  branchId: z.string(),
  patientId: z.string(),
  doctorId: z.string(),
  appointmentId: z.string().optional(),
  templateId: z.string().optional(),
  subjective: z.string().max(5000).optional(),
  objective: z.string().max(5000).optional(),
  assessment: z.string().max(5000).optional(),
  plan: z.string().max(5000).optional(),
  vitals: vitalsDto,
  diagnoses: z.array(diagnosisDto).max(50).optional(),
  visitMedications: z.array(visitMedicationDto).max(50).optional(),
  templateData: z.record(z.unknown()).optional(),
});

export const visitUpdateDto = z.object({
  // Slice 4b: attach a specialty template + its structured data to a visit.
  templateId: z.string().optional(),
  subjective: z.string().max(5000).optional(),
  objective: z.string().max(5000).optional(),
  assessment: z.string().max(5000).optional(),
  plan: z.string().max(5000).optional(),
  vitals: vitalsDto,
  diagnoses: z.array(diagnosisDto).max(50).optional(),
  visitMedications: z.array(visitMedicationDto).max(50).optional(),
  templateData: z.record(z.unknown()).optional(),
});

const allergySeverities = ['MILD', 'MODERATE', 'SEVERE'] as const;
export const allergyDto = z.object({
  branchId: z.string(),
  patientId: z.string(),
  allergen: z.string().min(1).max(200),
  severity: z.enum(allergySeverities).optional(),
  reaction: z.string().max(500).optional(),
  note: z.string().max(500).optional(),
});

export const medicationDto = z.object({
  branchId: z.string(),
  patientId: z.string(),
  name: z.string().min(1).max(200),
  dose: z.string().max(100).optional(),
  frequency: z.string().max(100).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  active: z.boolean().optional(),
});

const prescriptionItemDto = z.object({
  generic: z.string().min(1).max(200),
  ingredient: z.string().max(200).optional(),
  route: z.string().min(1).max(100),
  dose: z.string().min(1).max(100),
  frequency: z.string().min(1).max(100),
  durationDays: z.number().int().positive().max(365).optional(),
  quantity: z.number().int().positive().max(1000).optional(),
  instructions: z.string().max(500).optional(),
});

export const prescriptionDto = z.object({
  branchId: z.string(),
  patientId: z.string(),
  doctorId: z.string(),
  visitId: z.string().optional(),
  items: z.array(prescriptionItemDto).min(1).max(20),
});

const attachmentKinds = ['LAB_RESULT', 'RADIOLOGY', 'PHOTO_BEFORE', 'PHOTO_AFTER', 'DOCUMENT'] as const;
export const attachmentDto = z.object({
  branchId: z.string(),
  patientId: z.string(),
  visitId: z.string().optional(),
  kind: z.enum(attachmentKinds),
  fileRef: z.string().min(1).max(500),
  fileName: z.string().max(200).optional(),
  mimeType: z.string().max(100).optional(),
  note: z.string().max(500).optional(),
});

// ---- Slice 4b: specialty templates / treatment plans / growth ----
const templateSpecialties = ['DENTAL', 'DERMATOLOGY', 'PHYSIOTHERAPY', 'PEDIATRICS', 'GENERAL'] as const;

// Tenant custom template (built-ins are code constants in the service).
export const templateDto = z.object({
  name: z.string().min(1).max(200),
  specialty: z.enum(templateSpecialties),
  schema: z.array(z.object({ key: z.string().min(1), label: z.string().min(1), type: z.string().min(1), options: z.array(z.string()).optional(), required: z.boolean().optional() })).min(1).max(50),
});
export type TemplateInput = z.infer<typeof templateDto>;

// Multi-visit treatment plan (physio / dental).
export const planDto = z.object({
  branchId: z.string(),
  patientId: z.string(),
  doctorId: z.string(),
  specialty: z.enum(templateSpecialties),
  diagnosis: z.string().max(500).optional(),
  goals: z.array(z.string().max(300)).max(20).optional(),
  sessionsPlanned: z.number().int().min(0).max(500),
  startDate: z.string().datetime().optional(),
  reevaluateAt: z.string().datetime().optional(),
});
export type PlanInput = z.infer<typeof planDto>;
export const planProgressDto = z.object({ increment: z.number().int().min(1).max(100).optional() });
export type PlanProgressInput = z.infer<typeof planProgressDto>;

// Pediatrics growth + vaccinations.
export const growthDto = z.object({
  branchId: z.string(),
  patientId: z.string(),
  date: z.string().datetime().optional(),
  weightKg: z.number().positive().max(500).optional(),
  heightCm: z.number().positive().max(300).optional(),
  headCircCm: z.number().positive().max(200).optional(),
  vaccine: z.string().max(200).optional(),
  vaccineDate: z.string().datetime().optional(),
  note: z.string().max(500).optional(),
});
export type GrowthInput = z.infer<typeof growthDto>;
