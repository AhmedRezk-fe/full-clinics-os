import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

// Insurance repository — the ONLY place that talks to Prisma for this feature.
@Injectable()
export class InsuranceRepository {
  constructor(private prisma: PrismaService) {}

  findPatient(tenantId: string, id: string) {
    return this.prisma.patient.findFirst({ where: { id, tenantId }, select: { id: true } });
  }
  findVisit(tenantId: string, id: string) {
    return this.prisma.visit.findFirst({ where: { id, tenantId }, select: { id: true, diagnoses: true } });
  }
  findInvoice(tenantId: string, id: string) {
    return this.prisma.invoice.findFirst({ where: { id, tenantId }, select: { id: true, patientId: true, totalSar: true } });
  }

  // ---- Coverages ----
  createCoverage(data: { tenantId: string; branchId: string; patientId: string; insurerName: string; insurerCode: string; policyNumber: string; memberId?: string; validFrom?: Date; validTo?: Date; status: string }) {
    return this.prisma.patientCoverage.create({ data: data as never });
  }
  findCoverage(tenantId: string, id: string) {
    return this.prisma.patientCoverage.findFirst({ where: { id, tenantId } });
  }
  findCoverages(tenantId: string, patientId?: string, branchId?: string) {
    return this.prisma.patientCoverage.findMany({ where: { tenantId, ...(patientId ? { patientId } : {}), ...(branchId ? { branchId } : {}) }, orderBy: { createdAt: 'desc' } });
  }

  // ---- Eligibility ----
  createEligibility(data: { tenantId: string; branchId: string; patientId: string; coverageId?: string; visitId?: string; purpose: 'VALIDATION' | 'BENEFIT' | 'DISCOVERY'; status: 'PENDING'; providerStatus: 'NOT_CONNECTED'; checkedBy: string; notes?: string }) {
    return this.prisma.eligibilityCheck.create({ data: { ...data, purpose: data.purpose as never, status: data.status as never, providerStatus: data.providerStatus as never } });
  }
  findEligibility(tenantId: string, id: string) {
    return this.prisma.eligibilityCheck.findFirst({ where: { id, tenantId } });
  }
  updateEligibility(id: string, data: { status: 'ELIGIBLE' | 'NOT_ELIGIBLE' | 'ERROR' | 'MANUAL'; responseRef?: string; benefits?: object; copaySar?: number; notes?: string; checkedBy: string }) {
    return this.prisma.eligibilityCheck.update({ where: { id }, data: { ...data, status: data.status as never, benefits: data.benefits as never, checkedAt: new Date() } });
  }
  findEligibilityChecks(tenantId: string, patientId?: string, branchId?: string, status?: string) {
    return this.prisma.eligibilityCheck.findMany({ where: { tenantId, ...(patientId ? { patientId } : {}), ...(branchId ? { branchId } : {}), ...(status ? { status: status as never } : {}) }, orderBy: { createdAt: 'desc' } });
  }

  // ---- Prior authorizations ----
  createPriorAuth(data: { tenantId: string; branchId: string; patientId: string; visitId?: string; coverageId?: string; serviceDescription: string; notes?: string }) {
    return this.prisma.priorAuthorization.create({ data: { ...data } });
  }
  findPriorAuth(tenantId: string, id: string) {
    return this.prisma.priorAuthorization.findFirst({ where: { id, tenantId } });
  }
  updatePriorAuth(id: string, data: { status: 'DRAFT' | 'REQUESTED' | 'APPROVED' | 'REJECTED' | 'EXPIRED'; authNumber?: string; notes?: string; requestedAt?: Date; decidedAt?: Date }) {
    return this.prisma.priorAuthorization.update({ where: { id }, data: { ...data, status: data.status as never } });
  }
  findPriorAuths(tenantId: string, patientId?: string, branchId?: string, status?: string) {
    return this.prisma.priorAuthorization.findMany({ where: { tenantId, ...(patientId ? { patientId } : {}), ...(branchId ? { branchId } : {}), ...(status ? { status: status as never } : {}) }, orderBy: { createdAt: 'desc' } });
  }

  // ---- Claims ----
  countClaims(tenantId: string) {
    return this.prisma.insuranceClaim.count({ where: { tenantId } });
  }
  createClaim(data: { tenantId: string; branchId: string; patientId: string; visitId?: string; invoiceId?: string; coverageId?: string; claimNumber: string; insurerName: string; insurerCode: string; totalSar: number; insurerShareSar: number; patientShareSar: number; diagnosisCodes: string[]; serviceCodes: string[]; authorizationRef?: string; providerStatus: 'NOT_CONNECTED' }) {
    return this.prisma.insuranceClaim.create({ data: { ...data, providerStatus: data.providerStatus as never } });
  }
  findClaim(tenantId: string, id: string) {
    return this.prisma.insuranceClaim.findFirst({ where: { id, tenantId } });
  }
  updateClaim(id: string, data: { status: 'DRAFT' | 'READY' | 'SUBMITTED' | 'ACKNOWLEDGED' | 'APPROVED' | 'PARTIALLY_APPROVED' | 'REJECTED' | 'PAID' | 'APPEALED'; submittedAt?: Date; adjudicationNotes?: string; remittanceRef?: string }) {
    return this.prisma.insuranceClaim.update({ where: { id }, data: { ...data, status: data.status as never } });
  }
  findClaims(tenantId: string, branchId?: string, status?: string, patientId?: string) {
    return this.prisma.insuranceClaim.findMany({ where: { tenantId, ...(branchId ? { branchId } : {}), ...(status ? { status: status as never } : {}), ...(patientId ? { patientId } : {}) }, orderBy: { createdAt: 'desc' } });
  }
}
