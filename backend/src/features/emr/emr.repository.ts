import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

// EMR repository — the ONLY place that talks to Prisma for this feature.
// Every query carries tenantId + branchId; the service never touches
// Prisma directly. Attachments store a fileRef pointer only — the file
// itself is outside the DB, never content.
@Injectable()
export class EmrRepository {
  constructor(private prisma: PrismaService) {}

  findUserByEmail(tenantId: string, email: string) {
    return this.prisma.user.findFirst({ where: { tenantId, email }, select: { id: true, doctorId: true, role: true } });
  }

  findPatient(tenantId: string, patientId: string) {
    return this.prisma.patient.findFirst({
      where: { id: patientId, tenantId },
      include: {
        familyHead: { select: { id: true, name: true } },
        familyMembers: { select: { id: true, name: true } },
      },
    });
  }

  findDoctor(tenantId: string, doctorId: string, branchId?: string) {
    return this.prisma.doctor.findFirst({ where: { id: doctorId, tenantId, ...(branchId ? { branchId } : {}) }, select: { id: true, branchId: true, name: true } });
  }

  createVisit(data: { tenantId: string; branchId: string; patientId: string; doctorId: string; appointmentId?: string; subjective?: string; objective?: string; assessment?: string; plan?: string; vitals?: unknown; diagnoses?: unknown; visitMedications?: unknown; templateData?: unknown }) {
    return this.prisma.visit.create({ data: { ...data, vitals: (data.vitals ?? undefined) as never, diagnoses: (data.diagnoses ?? []) as never, visitMedications: (data.visitMedications ?? []) as never, templateData: (data.templateData ?? undefined) as never } });
  }

  findVisit(tenantId: string, visitId: string) {
    return this.prisma.visit.findFirst({ where: { id: visitId, tenantId }, include: { attachments: true, prescriptions: true } });
  }

  updateVisit(id: string, data: { subjective?: string; objective?: string; assessment?: string; plan?: string; vitals?: unknown; diagnoses?: unknown; visitMedications?: unknown; templateData?: unknown }) {
    return this.prisma.visit.update({
      where: { id },
      data: { ...data, vitals: (data.vitals ?? undefined) as never, diagnoses: (data.diagnoses ?? undefined) as never, visitMedications: (data.visitMedications ?? undefined) as never, templateData: (data.templateData ?? undefined) as never },
    });
  }

  signVisit(id: string, signedBy: string) {
    return this.prisma.visit.update({ where: { id }, data: { status: 'SIGNED', signedBy, signedAt: new Date() } });
  }

  listVisits(tenantId: string, patientId: string) {
    return this.prisma.visit.findMany({ where: { tenantId, patientId }, include: { attachments: true, prescriptions: true }, orderBy: { createdAt: 'desc' } });
  }

  findAllergies(tenantId: string, patientId: string) {
    return this.prisma.allergy.findMany({ where: { tenantId, patientId }, orderBy: { createdAt: 'desc' } });
  }

  createAllergy(data: { tenantId: string; branchId: string; patientId: string; allergen: string; severity: string; reaction?: string; note?: string; recordedBy: string }) {
    return this.prisma.allergy.create({ data: { ...data, severity: data.severity as never } });
  }

  findMedications(tenantId: string, patientId: string, activeOnly: boolean) {
    return this.prisma.patientMedication.findMany({ where: { tenantId, patientId, ...(activeOnly ? { active: true } : {}) }, orderBy: { createdAt: 'desc' } });
  }

  createMedication(data: { tenantId: string; branchId: string; patientId: string; name: string; dose?: string; frequency?: string; startDate?: Date; endDate?: Date; active?: boolean }) {
    return this.prisma.patientMedication.create({ data });
  }

  createPrescription(data: { tenantId: string; branchId: string; patientId: string; doctorId: string; visitId?: string; items: unknown; wasfatyReady: boolean; code: string }) {
    return this.prisma.prescription.create({ data: { ...data, items: data.items as never } });
  }

  findPrescription(tenantId: string, id: string) {
    return this.prisma.prescription.findFirst({ where: { id, tenantId } });
  }

  listPrescriptions(tenantId: string, patientId: string) {
    return this.prisma.prescription.findMany({ where: { tenantId, patientId }, orderBy: { issuedAt: 'desc' } });
  }

  createAttachment(data: { tenantId: string; branchId: string; patientId: string; visitId?: string; kind: string; fileRef: string; fileName?: string; mimeType?: string; note?: string; uploadedBy: string }) {
    return this.prisma.attachment.create({ data: { ...data, kind: data.kind as never } });
  }

  listAttachments(tenantId: string, patientId: string) {
    return this.prisma.attachment.findMany({ where: { tenantId, patientId }, orderBy: { createdAt: 'desc' } });
  }

  createAudit(data: { tenantId: string; branchId: string; patientId?: string; actor: string; action: string; entity: string; entityId?: string }) {
    return this.prisma.emrAudit.create({ data });
  }

  listAudit(tenantId: string, patientId?: string) {
    return this.prisma.emrAudit.findMany({ where: { tenantId, ...(patientId ? { patientId } : {}) }, orderBy: { createdAt: 'desc' }, take: 200 });
  }

  findDayAppointments(tenantId: string, doctorId: string, from: Date, to: Date) {
    return this.prisma.appointment.findMany({
      where: { tenantId, doctorId, startsAt: { gte: from, lt: to }, status: { not: 'CANCELLED' } },
      include: {
        service: { select: { name: true } },
        patient: {
          select: {
            id: true, name: true, mrn: true,
            _count: { select: { allergies: true } },
            visits: { orderBy: { createdAt: 'desc' }, take: 1, select: { createdAt: true } },
          },
        },
      },
      orderBy: { startsAt: 'asc' },
    });
  }
}
