import { ForbiddenException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { EmrRepository } from './emr.repository';

// EMR (Clinical Depth) — business logic only. The service never touches
// Prisma directly; the repository owns it. Patient files are doctor-only:
// RECEPTIONIST / FINANCE / VIEWER get 403. Every open/create/edit/sign of
// a patient file writes an EmrAudit row. A SIGNED visit locks (Complete &
// Sign) — edits after signing are rejected with 422. Prescriptions are
// Wasfaty-READY fields only — no live Wasfaty integration exists (Wasfaty
// is an MOH/NUPCO service for government PHCCs/hospitals, no public API).

export interface Vitals { bpSys?: number; bpDia?: number; hr?: number; tempC?: number; spo2?: number; weightKg?: number; heightCm?: number }
export interface PrescriptionItem { generic: string; ingredient?: string; route: string; dose: string; frequency: string; durationDays?: number; quantity?: number; instructions?: string }

/**
 * Built-in specialty templates (Slice 4b) — code constants, not DB rows.
 * Field definitions: [{ key, label, type, options?, required? }].
 * A clinic can add its own custom templates (DB rows) on top of these.
 */
export interface TemplateField { key: string; label: string; type: string; options?: string[]; required?: boolean }
export interface BuiltInTemplate { id: string; name: string; specialty: string; schema: TemplateField[] }
export const BUILT_IN_TEMPLATES: BuiltInTemplate[] = [
  { id: 'builtin:dental-tooth-chart', name: 'Dental Tooth Chart (FDI)', specialty: 'DENTAL', schema: [
    { key: 'tooth', label: 'Tooth (FDI 11-48)', type: 'tooth', required: true },
    { key: 'status', label: 'Tooth status', type: 'select', options: ['healthy', 'caries', 'filling', 'crown', 'missing', 'implant'], required: true },
    { key: 'note', label: 'Note', type: 'text' },
  ] },
  { id: 'builtin:derma-body-diagram', name: 'Dermatology Body Diagram', specialty: 'DERMATOLOGY', schema: [
    { key: 'region', label: 'Body region', type: 'select', options: ['face', 'scalp', 'neck', 'chest', 'back', 'arms', 'hands', 'legs', 'feet'], required: true },
    { key: 'lesion', label: 'Lesion type', type: 'select', options: ['acne', 'psoriasis', 'eczema', 'mole', 'rash', 'other'] },
    { key: 'grade', label: 'Grade (1-4)', type: 'number' },
    { key: 'note', label: 'Note', type: 'text' },
  ] },
  { id: 'builtin:physio-plan', name: 'Physiotherapy Plan', specialty: 'PHYSIOTHERAPY', schema: [
    { key: 'goal', label: 'Treatment goal', type: 'text', required: true },
    { key: 'exercises', label: 'Home exercises', type: 'text' },
    { key: 'sessionsPlanned', label: 'Sessions planned', type: 'number', required: true },
    { key: 'progress', label: 'Progress measure', type: 'text' },
  ] },
  { id: 'builtin:peds-growth', name: 'Pediatrics Growth + Vaccines', specialty: 'PEDIATRICS', schema: [
    { key: 'weightKg', label: 'Weight (kg)', type: 'number', required: true },
    { key: 'heightCm', label: 'Height (cm)', type: 'number' },
    { key: 'headCircCm', label: 'Head circumference (cm)', type: 'number' },
    { key: 'vaccine', label: 'Vaccine given', type: 'text' },
  ] },
  { id: 'builtin:general-chronic', name: 'General Chronic Follow-up', specialty: 'GENERAL', schema: [
    { key: 'condition', label: 'Chronic condition', type: 'text', required: true },
    { key: 'followUpWeeks', label: 'Follow-up interval (weeks)', type: 'number' },
    { key: 'medReview', label: 'Medication review', type: 'text' },
  ] },
];

/** BMI from metric vitals; null when weight/height are missing. Never stored. */
export function calcBmi(weightKg?: number, heightCm?: number): number | null {
  if (!weightKg || !heightCm || weightKg <= 0 || heightCm <= 0) return null;
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 10) / 10;
}

/** Out-of-range flags for metric vitals (Saudi clinic thresholds). */
export function vitalFlags(v: Vitals): string[] {
  const flags: string[] = [];
  if ((v.bpSys !== undefined && v.bpSys > 140) || (v.bpDia !== undefined && v.bpDia > 90)) flags.push('high_bp');
  if ((v.hr !== undefined && v.hr < 50) || (v.hr !== undefined && v.hr > 100)) flags.push('abnormal_hr');
  if (v.tempC !== undefined && v.tempC > 38) flags.push('fever');
  if (v.spo2 !== undefined && v.spo2 < 95) flags.push('low_spo2');
  return flags;
}

/**
 * Allergy alert: case-insensitive match between the prescription items
 * (generic / ingredient) and the patient's allergens. Returns the matched
 * allergen names. Matching is substring-based PLUS a small drug-class map:
 * a plain substring check misses the clinically important case (a patient
 * allergic to "Penicillin" prescribed "Amoxicillin" — amoxicillin IS a
 * penicillin). The map is intentionally small and documented; it is a
 * warning aid, not a drug database. The alert is surfaced as a WARNING —
 * the doctor decides; it never auto-blocks a prescription and is never
 * hidden silently.
 */
const ALLERGY_CLASS_MAP: Record<string, string[]> = {
  penicillin: ['penicillin', 'amoxicillin', 'ampicillin', 'amox', 'augmentin', 'flucloxacillin', 'piperacillin'],
  sulfa: ['sulfa', 'sulfamethoxazole', 'bactrim', 'septrin', 'co-trimoxazole'],
  aspirin: ['aspirin', 'acetylsalicylic', 'ibuprofen', 'naproxen', 'diclofenac'],
};
export function allergyAlert(allergies: { allergen: string }[], items: PrescriptionItem[]): string[] {
  const matched = new Set<string>();
  for (const item of items) {
    const text = `${item.generic ?? ''} ${item.ingredient ?? ''}`.toLowerCase();
    const generic = (item.generic ?? '').toLowerCase();
    for (const a of allergies) {
      const allergen = (a.allergen ?? '').toLowerCase();
      if (!allergen) continue;
      const classMembers = ALLERGY_CLASS_MAP[allergen] ?? [allergen];
      if (classMembers.some((m) => text.includes(m)) || text.includes(allergen) || allergen.includes(generic)) matched.add(a.allergen);
    }
  }
  return [...matched];
}

/** Wasfaty-ready: every item has generic + route + dose + frequency. */
export function isWasfatyReady(items: PrescriptionItem[]): boolean {
  return items.length > 0 && items.every((i) => i.generic?.trim() && i.route?.trim() && i.dose?.trim() && i.frequency?.trim());
}

export function prescriptionCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `RX-${s}`;
}

export interface AuthContext { userId: string; email: string; role: string }

const CLINICAL_ROLES = ['DOCTOR', 'OWNER', 'ADMIN', 'MANAGER'];

@Injectable()
export class EmrService {
  constructor(private repo: EmrRepository) {}

  private requireClinical(role: string) {
    if (!CLINICAL_ROLES.includes(role)) throw new ForbiddenException('patient files are for clinical staff only');
  }

  private async mustOwnPatient(tenantId: string, patientId: string) {
    const patient = await this.repo.findPatient(tenantId, patientId);
    if (!patient) throw new NotFoundException('patient not found in this tenant');
    return patient;
  }

  private async mustOwnDoctor(tenantId: string, doctorId: string, branchId: string) {
    const doctor = await this.repo.findDoctor(tenantId, doctorId, branchId);
    if (!doctor) throw new NotFoundException('doctor not found in this tenant/branch');
    return doctor;
  }

  // A template id is either a built-in constant (builtin:...) or a tenant
  // custom row. Anything else is a 404 — never silently accept an id.
  private async mustOwnTemplate(tenantId: string, templateId: string) {
    const builtin = BUILT_IN_TEMPLATES.find((t) => t.id === templateId);
    if (builtin) return { ...builtin, builtIn: true };
    const row = await this.repo.findTemplate(tenantId, templateId);
    if (!row) throw new NotFoundException('template not found in this tenant');
    return { ...row, builtIn: false };
  }

  async createVisit(tenantId: string, input: { branchId: string; patientId: string; doctorId: string; appointmentId?: string; subjective?: string; objective?: string; assessment?: string; plan?: string; vitals?: Vitals; diagnoses?: unknown; visitMedications?: unknown; templateId?: string; templateData?: unknown }, actor: string, role: string) {
    this.requireClinical(role);
    await this.mustOwnPatient(tenantId, input.patientId);
    await this.mustOwnDoctor(tenantId, input.doctorId, input.branchId);
    if (input.templateId) await this.mustOwnTemplate(tenantId, input.templateId);
    const visit = await this.repo.createVisit({ tenantId, ...input });
    await this.repo.createAudit({ tenantId, branchId: input.branchId, patientId: input.patientId, actor, action: 'CREATE', entity: 'visit', entityId: visit.id });
    return visit;
  }

  async getVisit(tenantId: string, visitId: string, role: string) {
    this.requireClinical(role);
    const visit = await this.repo.findVisit(tenantId, visitId);
    if (!visit) throw new NotFoundException('visit not found in this tenant');
    return visit;
  }

  async updateVisit(tenantId: string, visitId: string, input: { subjective?: string; objective?: string; assessment?: string; plan?: string; vitals?: Vitals; diagnoses?: unknown; visitMedications?: unknown; templateId?: string; templateData?: unknown }, actor: string, role: string) {
    this.requireClinical(role);
    const visit = await this.repo.findVisit(tenantId, visitId);
    if (!visit) throw new NotFoundException('visit not found in this tenant');
    if (visit.status === 'SIGNED') throw new UnprocessableEntityException('a signed visit is locked and cannot be edited');
    if (input.templateId) await this.mustOwnTemplate(tenantId, input.templateId);
    const updated = await this.repo.updateVisit(visitId, input);
    await this.repo.createAudit({ tenantId, branchId: visit.branchId, patientId: visit.patientId, actor, action: 'EDIT', entity: 'visit', entityId: visitId });
    return updated;
  }

  async signVisit(tenantId: string, visitId: string, actor: string, role: string) {
    this.requireClinical(role);
    const visit = await this.repo.findVisit(tenantId, visitId);
    if (!visit) throw new NotFoundException('visit not found in this tenant');
    if (visit.status === 'SIGNED') throw new UnprocessableEntityException('visit is already signed');
    const signed = await this.repo.signVisit(visitId, actor);
    await this.repo.createAudit({ tenantId, branchId: visit.branchId, patientId: visit.patientId, actor, action: 'SIGN', entity: 'visit', entityId: visitId });
    return signed;
  }

  /** Full patient file: demographics + family + allergies + active meds +
   *  visits (latest first, with attachments + prescriptions) + prescriptions
   *  + attachments. Writes an OPEN audit row. */
  async getPatientFile(tenantId: string, patientId: string, actor: string, role: string) {
    this.requireClinical(role);
    const patient = await this.mustOwnPatient(tenantId, patientId);
    const [allergies, medications, visits, prescriptions, attachments, growthRecords, treatmentPlans] = await Promise.all([
      this.repo.findAllergies(tenantId, patientId),
      this.repo.findMedications(tenantId, patientId, true),
      this.repo.listVisits(tenantId, patientId),
      this.repo.listPrescriptions(tenantId, patientId),
      this.repo.listAttachments(tenantId, patientId),
      this.repo.listGrowth(tenantId, patientId),
      this.repo.listPlans(tenantId, patientId),
    ]);
    await this.repo.createAudit({ tenantId, branchId: patient.branchId, patientId, actor, action: 'OPEN', entity: 'file', entityId: patientId });
    return { patient, allergies, medications, visits, prescriptions, attachments, growthRecords, treatmentPlans };
  }

  // Polish slice: patients list (clinical roles only, same as patient files).
  async listPatients(tenantId: string, role: string) {
    this.requireClinical(role);
    return this.repo.listPatients(tenantId);
  }

  async listAllergies(tenantId: string, patientId: string, role: string) {
    this.requireClinical(role);
    await this.mustOwnPatient(tenantId, patientId);
    return this.repo.findAllergies(tenantId, patientId);
  }

  async addAllergy(tenantId: string, input: { branchId: string; patientId: string; allergen: string; severity?: string; reaction?: string; note?: string }, actor: string, role: string) {
    this.requireClinical(role);
    await this.mustOwnPatient(tenantId, input.patientId);
    const allergy = await this.repo.createAllergy({ tenantId, ...input, severity: input.severity ?? 'MODERATE', recordedBy: actor });
    await this.repo.createAudit({ tenantId, branchId: input.branchId, patientId: input.patientId, actor, action: 'CREATE', entity: 'allergy', entityId: allergy.id });
    return allergy;
  }

  async listMedications(tenantId: string, patientId: string, role: string) {
    this.requireClinical(role);
    await this.mustOwnPatient(tenantId, patientId);
    return this.repo.findMedications(tenantId, patientId, true);
  }

  async addMedication(tenantId: string, input: { branchId: string; patientId: string; name: string; dose?: string; frequency?: string; startDate?: string; endDate?: string; active?: boolean }, actor: string, role: string) {
    this.requireClinical(role);
    await this.mustOwnPatient(tenantId, input.patientId);
    const med = await this.repo.createMedication({
      tenantId, branchId: input.branchId, patientId: input.patientId, name: input.name, dose: input.dose, frequency: input.frequency,
      startDate: input.startDate ? new Date(input.startDate) : undefined, endDate: input.endDate ? new Date(input.endDate) : undefined, active: input.active ?? true,
    });
    await this.repo.createAudit({ tenantId, branchId: input.branchId, patientId: input.patientId, actor, action: 'CREATE', entity: 'medication', entityId: med.id });
    return med;
  }

  async addAttachment(tenantId: string, input: { branchId: string; patientId: string; visitId?: string; kind: string; fileRef: string; fileName?: string; mimeType?: string; note?: string }, actor: string, role: string) {
    this.requireClinical(role);
    await this.mustOwnPatient(tenantId, input.patientId);
    if (input.visitId) {
      const visit = await this.repo.findVisit(tenantId, input.visitId);
      if (!visit) throw new NotFoundException('visit not found in this tenant');
    }
    const attachment = await this.repo.createAttachment({ tenantId, ...input, uploadedBy: actor });
    await this.repo.createAudit({ tenantId, branchId: input.branchId, patientId: input.patientId, actor, action: 'CREATE', entity: 'attachment', entityId: attachment.id });
    return attachment;
  }

  async createPrescription(tenantId: string, input: { branchId: string; patientId: string; doctorId: string; visitId?: string; items: PrescriptionItem[] }, actor: string, role: string) {
    this.requireClinical(role);
    await this.mustOwnPatient(tenantId, input.patientId);
    await this.mustOwnDoctor(tenantId, input.doctorId, input.branchId);
    if (input.visitId) {
      const visit = await this.repo.findVisit(tenantId, input.visitId);
      if (!visit) throw new NotFoundException('visit not found in this tenant');
    }
    const allergies = await this.repo.findAllergies(tenantId, input.patientId);
    const alert = allergyAlert(allergies, input.items);
    const prescription = await this.repo.createPrescription({
      tenantId, branchId: input.branchId, patientId: input.patientId, doctorId: input.doctorId,
      visitId: input.visitId, items: input.items, wasfatyReady: isWasfatyReady(input.items), code: prescriptionCode(),
    });
    await this.repo.createAudit({ tenantId, branchId: input.branchId, patientId: input.patientId, actor, action: 'CREATE', entity: 'prescription', entityId: prescription.id });
    return { prescription, allergyAlert: alert };
  }

  async getPrescription(tenantId: string, id: string, role: string) {
    this.requireClinical(role);
    const rx = await this.repo.findPrescription(tenantId, id);
    if (!rx) throw new NotFoundException('prescription not found in this tenant');
    return rx;
  }

  /** Doctor Day View: a doctor's appointments for one day + a patient
   *  summary per appointment (name, MRN, allergy count, last visit).
   *  A DOCTOR sees only their own day; OWNER/ADMIN/MANAGER see any doctor. */
  async dayView(tenantId: string, auth: AuthContext, doctorId: string, date: string) {
    if (auth.role === 'DOCTOR') {
      const me = await this.repo.findUserByEmail(tenantId, auth.email);
      if (!me?.doctorId || me.doctorId !== doctorId) throw new ForbiddenException('a doctor sees only their own day');
    } else if (!CLINICAL_ROLES.includes(auth.role)) {
      throw new ForbiddenException('day view is for clinical staff only');
    }
    const doctor = await this.repo.findDoctor(tenantId, doctorId);
    if (!doctor) throw new NotFoundException('doctor not found in this tenant');
    const day = new Date(`${date}T00:00:00`);
    if (Number.isNaN(day.getTime())) throw new UnprocessableEntityException('invalid date');
    const from = day;
    const to = new Date(day.getTime() + 86400000);
    const rows = await this.repo.findDayAppointments(tenantId, doctorId, from, to);
    return rows.map((a: any) => ({
      appointmentId: a.id, startsAt: a.startsAt, endsAt: a.endsAt, status: a.status, serviceName: a.service?.name,
      patient: { id: a.patient.id, name: a.patient.name, mrn: a.patient.mrn, allergiesCount: a.patient._count?.allergies ?? 0, lastVisitAt: a.patient.visits?.[0]?.createdAt ?? null },
    }));
  }

  // ---- Slice 4b: specialty templates / treatment plans / growth ----
  async listTemplates(tenantId: string, specialty: string | undefined, role: string) {
    this.requireClinical(role);
    const custom = await this.repo.listTemplates(tenantId, specialty);
    const builtins = BUILT_IN_TEMPLATES
      .filter((t) => !specialty || t.specialty === specialty)
      .map((t) => ({ ...t, tenantId, active: true, builtIn: true, createdAt: null }));
    return [...builtins, ...custom.map((c) => ({ ...c, builtIn: false }))];
  }

  async createTemplate(tenantId: string, input: { name: string; specialty: string; schema: unknown }, actor: string, role: string) {
    if (!['OWNER', 'ADMIN', 'MANAGER'].includes(role)) throw new ForbiddenException('only owner/admin/manager can create templates');
    const created = await this.repo.createTemplate(tenantId, input);
    return { ...created, builtIn: false };
  }

  async createPlan(tenantId: string, input: { branchId: string; patientId: string; doctorId: string; specialty: string; diagnosis?: string; goals?: string[]; sessionsPlanned: number; startDate?: string; reevaluateAt?: string }, actor: string, role: string) {
    this.requireClinical(role);
    await this.mustOwnPatient(tenantId, input.patientId);
    await this.mustOwnDoctor(tenantId, input.doctorId, input.branchId);
    const plan = await this.repo.createPlan(tenantId, { ...input, startDate: input.startDate ? new Date(input.startDate) : undefined, reevaluateAt: input.reevaluateAt ? new Date(input.reevaluateAt) : undefined });
    await this.repo.createAudit({ tenantId, branchId: input.branchId, patientId: input.patientId, actor, action: 'CREATE', entity: 'plan', entityId: plan.id });
    return plan;
  }

  async updatePlanProgress(tenantId: string, planId: string, increment: number, actor: string, role: string) {
    this.requireClinical(role);
    const plan = await this.repo.findPlan(tenantId, planId);
    if (!plan) throw new NotFoundException('plan not found in this tenant');
    if (plan.status === 'CANCELLED') throw new UnprocessableEntityException('a cancelled plan cannot progress');
    const done = Math.min(plan.sessionsDone + increment, plan.sessionsPlanned || plan.sessionsDone + increment);
    const completed = plan.sessionsPlanned > 0 && done >= plan.sessionsPlanned;
    const updated = await this.repo.updatePlan(planId, { sessionsDone: done, ...(completed ? { status: 'COMPLETED', endDate: new Date() } : {}) });
    await this.repo.createAudit({ tenantId, branchId: plan.branchId, patientId: plan.patientId, actor, action: 'EDIT', entity: 'plan', entityId: planId });
    return updated;
  }

  async listPlans(tenantId: string, patientId: string, role: string) {
    this.requireClinical(role);
    await this.mustOwnPatient(tenantId, patientId);
    return this.repo.listPlans(tenantId, patientId);
  }

  async addGrowthRecord(tenantId: string, input: { branchId: string; patientId: string; date?: string; weightKg?: number; heightCm?: number; headCircCm?: number; vaccine?: string; vaccineDate?: string; note?: string }, actor: string, role: string) {
    this.requireClinical(role);
    await this.mustOwnPatient(tenantId, input.patientId);
    const record = await this.repo.createGrowth(tenantId, { ...input, date: input.date ? new Date(input.date) : undefined, vaccineDate: input.vaccineDate ? new Date(input.vaccineDate) : undefined, recordedBy: actor });
    await this.repo.createAudit({ tenantId, branchId: input.branchId, patientId: input.patientId, actor, action: 'CREATE', entity: 'growth', entityId: record.id });
    return record;
  }

  async listGrowth(tenantId: string, patientId: string, role: string) {
    this.requireClinical(role);
    await this.mustOwnPatient(tenantId, patientId);
    return this.repo.listGrowth(tenantId, patientId);
  }

  async listAudit(tenantId: string, patientId: string | undefined, role: string) {
    if (role !== 'OWNER' && role !== 'ADMIN') throw new ForbiddenException('audit log is for owner/admin only');
    return this.repo.listAudit(tenantId, patientId);
  }
}
