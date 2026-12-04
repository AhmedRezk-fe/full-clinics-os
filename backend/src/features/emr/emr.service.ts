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

  async createVisit(tenantId: string, input: { branchId: string; patientId: string; doctorId: string; appointmentId?: string; subjective?: string; objective?: string; assessment?: string; plan?: string; vitals?: Vitals; diagnoses?: unknown; visitMedications?: unknown; templateData?: unknown }, actor: string, role: string) {
    this.requireClinical(role);
    await this.mustOwnPatient(tenantId, input.patientId);
    await this.mustOwnDoctor(tenantId, input.doctorId, input.branchId);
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

  async updateVisit(tenantId: string, visitId: string, input: { subjective?: string; objective?: string; assessment?: string; plan?: string; vitals?: Vitals; diagnoses?: unknown; visitMedications?: unknown; templateData?: unknown }, actor: string, role: string) {
    this.requireClinical(role);
    const visit = await this.repo.findVisit(tenantId, visitId);
    if (!visit) throw new NotFoundException('visit not found in this tenant');
    if (visit.status === 'SIGNED') throw new UnprocessableEntityException('a signed visit is locked and cannot be edited');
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
    const [allergies, medications, visits, prescriptions, attachments] = await Promise.all([
      this.repo.findAllergies(tenantId, patientId),
      this.repo.findMedications(tenantId, patientId, true),
      this.repo.listVisits(tenantId, patientId),
      this.repo.listPrescriptions(tenantId, patientId),
      this.repo.listAttachments(tenantId, patientId),
    ]);
    await this.repo.createAudit({ tenantId, branchId: patient.branchId, patientId, actor, action: 'OPEN', entity: 'file', entityId: patientId });
    return { patient, allergies, medications, visits, prescriptions, attachments };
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

  async listAudit(tenantId: string, patientId: string | undefined, role: string) {
    if (role !== 'OWNER' && role !== 'ADMIN') throw new ForbiddenException('audit log is for owner/admin only');
    return this.repo.listAudit(tenantId, patientId);
  }
}
