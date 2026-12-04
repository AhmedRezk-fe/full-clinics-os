export interface Vitals { bpSys?: number; bpDia?: number; hr?: number; tempC?: number; spo2?: number; weightKg?: number; heightCm?: number }
export interface Visit {
  id: string; patientId: string; doctorId: string; appointmentId?: string | null;
  status: 'DRAFT' | 'SIGNED'; subjective?: string | null; objective?: string | null;
  assessment?: string | null; plan?: string | null; vitals?: Vitals | null;
  diagnoses?: { icd10?: string; label: string }[]; visitMedications?: { name: string; dose?: string; frequency?: string }[];
  signedBy?: string | null; signedAt?: string | null; createdAt: string;
  templateId?: string | null; templateData?: Record<string, unknown> | null;
  attachments?: Attachment[]; prescriptions?: Prescription[];
}
export interface Allergy { id: string; allergen: string; severity: string; reaction?: string | null; note?: string | null }
export interface PatientMedication { id: string; name: string; dose?: string | null; frequency?: string | null; active: boolean }
export interface PrescriptionItem { generic: string; ingredient?: string; route: string; dose: string; frequency: string; durationDays?: number; quantity?: number; instructions?: string }
export interface Prescription { id: string; items: PrescriptionItem[]; status: string; wasfatyReady: boolean; code: string; issuedAt: string }
export interface Attachment { id: string; kind: string; fileRef: string; fileName?: string | null; note?: string | null; createdAt: string }
export interface PatientFile {
  patient: { id: string; name: string; phone: string; mrn?: string | null; nationalId?: string | null; dateOfBirth?: string | null; familyHead?: { id: string; name: string } | null; familyMembers?: { id: string; name: string }[] };
  allergies: Allergy[]; medications: PatientMedication[]; visits: Visit[]; prescriptions: Prescription[]; attachments: Attachment[];
  growthRecords?: GrowthRecord[]; treatmentPlans?: TreatmentPlan[];
}
export interface TemplateField { key: string; label: string; type: string; options?: string[]; required?: boolean }
export interface SpecialtyTemplate { id: string; name: string; specialty: string; schema: TemplateField[]; active: boolean; builtIn?: boolean }
export interface TreatmentPlan { id: string; specialty: string; diagnosis?: string | null; goals?: string[]; sessionsPlanned: number; sessionsDone: number; status: string; startDate?: string | null; endDate?: string | null; reevaluateAt?: string | null }
export interface GrowthRecord { id: string; date: string; weightKg?: number | null; heightCm?: number | null; headCircCm?: number | null; vaccine?: string | null; vaccineDate?: string | null; note?: string | null }
export interface DayViewRow {
  appointmentId: string; startsAt: string; endsAt: string; status: string; serviceName?: string;
  patient: { id: string; name: string; mrn?: string | null; allergiesCount: number; lastVisitAt?: string | null };
}
