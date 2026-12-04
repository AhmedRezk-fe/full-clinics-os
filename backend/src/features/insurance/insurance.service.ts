import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InsuranceRepository } from './insurance.repository';

// Insurance — nphies depth (Saudi National Platform for Health and
// Insurance Exchange Services, official IG portal.nphies.sa).
// Journey: registration → eligibility (real-time) → prior authorization
// → clinical care → coding (ICD-10-AM / ACHI / SBS) → claim generation
// → submission → front-end validation → payer routing → adjudication →
// remittance → payment → appeal.
//
// HONEST BOUNDARY: no nphies credentials exist, so the live provider is
// STUBBED. Every check/claim records providerStatus NOT_CONNECTED and
// the MANUAL path is the working one — exactly what the IG directs when
// the electronic route is unavailable (use the insurer portal/desk and
// record the date + the eligibility reference for later auths/claims).
// This service NEVER fabricates a live nphies response.

export interface ShareSplit { insurerShareSar: number; patientShareSar: number }
/** Split a total between insurer and patient by coverage percent. */
export function splitShares(totalSar: number, coveragePct: number): ShareSplit {
  if (totalSar < 0) throw new BadRequestException('total must be >= 0');
  if (coveragePct < 0 || coveragePct > 100) throw new BadRequestException('coverage percent must be 0-100');
  const insurerShareSar = Math.round((totalSar * coveragePct) / 100);
  return { insurerShareSar, patientShareSar: totalSar - insurerShareSar };
}

/** Per-tenant claim sequence, e.g. CLM-0001. Never reused. */
export function nextClaimNumber(existingCount: number): string {
  return `CLM-${String(existingCount + 1).padStart(4, '0')}`;
}

/** A claim is READY to submit when it has a total and diagnosis codes. */
export function claimReadyCheck(input: { totalSar: number; diagnosisCodes: string[] }): { ready: boolean; missing: string[] } {
  const missing: string[] = [];
  if (input.totalSar <= 0) missing.push('totalSar');
  if (input.diagnosisCodes.length === 0) missing.push('diagnosisCodes');
  return { ready: missing.length === 0, missing };
}

const MUTATE_ROLES = ['OWNER', 'ADMIN', 'MANAGER'];
const FRONTDESK_ROLES = ['OWNER', 'ADMIN', 'MANAGER', 'RECEPTIONIST'];

@Injectable()
export class InsuranceService {
  constructor(private repo: InsuranceRepository) {}

  private requireRole(role: string, allowed: string[]) {
    if (!allowed.includes(role)) throw new ForbiddenException('role not allowed for this action');
  }

  private async requirePatient(tenantId: string, patientId: string) {
    const p = await this.repo.findPatient(tenantId, patientId);
    if (!p) throw new NotFoundException('patient not found in this tenant');
    return p;
  }

  // ---- Coverages ----
  async createCoverage(tenantId: string, input: { branchId: string; patientId: string; insurerName: string; insurerCode: string; policyNumber: string; memberId?: string; validFrom?: string; validTo?: string; status?: string }, role: string) {
    this.requireRole(role, MUTATE_ROLES);
    await this.requirePatient(tenantId, input.patientId);
    return this.repo.createCoverage({
      tenantId, branchId: input.branchId, patientId: input.patientId,
      insurerName: input.insurerName, insurerCode: input.insurerCode,
      policyNumber: input.policyNumber, memberId: input.memberId,
      validFrom: input.validFrom ? new Date(input.validFrom) : undefined,
      validTo: input.validTo ? new Date(input.validTo) : undefined,
      status: input.status ?? 'ACTIVE',
    });
  }

  async listCoverages(tenantId: string, patientId?: string, branchId?: string) {
    return this.repo.findCoverages(tenantId, patientId, branchId);
  }

  // ---- Eligibility ----
  async createEligibility(tenantId: string, input: { branchId: string; patientId: string; coverageId?: string; visitId?: string; purpose?: 'VALIDATION' | 'BENEFIT' | 'DISCOVERY'; notes?: string }, actor: string, role: string) {
    this.requireRole(role, FRONTDESK_ROLES);
    await this.requirePatient(tenantId, input.patientId);
    if (input.coverageId) {
      const cov = await this.repo.findCoverage(tenantId, input.coverageId);
      if (!cov) throw new NotFoundException('coverage not found in this tenant');
    }
    if (input.visitId) {
      const visit = await this.repo.findVisit(tenantId, input.visitId);
      if (!visit) throw new NotFoundException('visit not found in this tenant');
    }
    // Live call would go here once the clinic's nphies account is wired.
    // Until then the check is PENDING + NOT_CONNECTED — never a fake reply.
    return this.repo.createEligibility({
      tenantId, branchId: input.branchId, patientId: input.patientId,
      coverageId: input.coverageId, visitId: input.visitId,
      purpose: input.purpose ?? 'VALIDATION', status: 'PENDING',
      providerStatus: 'NOT_CONNECTED', checkedBy: actor, notes: input.notes,
    });
  }

  async confirmEligibility(tenantId: string, id: string, input: { status: 'ELIGIBLE' | 'NOT_ELIGIBLE' | 'ERROR' | 'MANUAL'; responseRef?: string; benefits?: { covered?: string[]; copaySar?: number; exclusions?: string[] }; copaySar?: number; notes?: string }, actor: string, role: string) {
    this.requireRole(role, FRONTDESK_ROLES);
    const row = await this.repo.findEligibility(tenantId, id);
    if (!row) throw new NotFoundException('eligibility check not found in this tenant');
    if (row.status !== 'PENDING') throw new BadRequestException('only a pending check can be confirmed');
    return this.repo.updateEligibility(id, {
      status: input.status as never,
      responseRef: input.responseRef,
      benefits: input.benefits ? (input.benefits as never) : undefined,
      copaySar: input.copaySar ?? input.benefits?.copaySar,
      notes: input.notes,
      checkedBy: actor,
    });
  }

  async listEligibility(tenantId: string, patientId?: string, branchId?: string, status?: string) {
    return this.repo.findEligibilityChecks(tenantId, patientId, branchId, status);
  }

  // ---- Prior authorization ----
  async createPriorAuth(tenantId: string, input: { branchId: string; patientId: string; visitId?: string; coverageId?: string; serviceDescription: string; notes?: string }, role: string) {
    this.requireRole(role, MUTATE_ROLES);
    await this.requirePatient(tenantId, input.patientId);
    return this.repo.createPriorAuth({ tenantId, ...input });
  }

  async requestPriorAuth(tenantId: string, id: string, role: string) {
    this.requireRole(role, MUTATE_ROLES);
    const row = await this.repo.findPriorAuth(tenantId, id);
    if (!row) throw new NotFoundException('prior authorization not found in this tenant');
    if (row.status !== 'DRAFT') throw new BadRequestException('only a draft can be requested');
    return this.repo.updatePriorAuth(id, { status: 'REQUESTED', requestedAt: new Date() });
  }

  async decidePriorAuth(tenantId: string, id: string, input: { status: 'APPROVED' | 'REJECTED'; authNumber?: string; notes?: string }, role: string) {
    this.requireRole(role, MUTATE_ROLES);
    const row = await this.repo.findPriorAuth(tenantId, id);
    if (!row) throw new NotFoundException('prior authorization not found in this tenant');
    if (row.status !== 'REQUESTED') throw new BadRequestException('only a requested authorization can be decided');
    if (input.status === 'APPROVED' && !input.authNumber) throw new BadRequestException('an approved authorization needs its auth number');
    return this.repo.updatePriorAuth(id, { status: input.status as never, authNumber: input.authNumber, notes: input.notes, decidedAt: new Date() });
  }

  async listPriorAuths(tenantId: string, patientId?: string, branchId?: string, status?: string) {
    return this.repo.findPriorAuths(tenantId, patientId, branchId, status);
  }

  // ---- Claims ----
  async createClaim(tenantId: string, input: { branchId: string; patientId: string; visitId?: string; invoiceId?: string; coverageId?: string; insurerName: string; insurerCode: string; coveragePct: number; diagnosisCodes?: string[]; serviceCodes?: string[]; authorizationRef?: string }, role: string) {
    this.requireRole(role, MUTATE_ROLES);
    await this.requirePatient(tenantId, input.patientId);
    let totalSar: number | null = null;
    let diagnosisCodes = input.diagnosisCodes ?? [];
    if (input.invoiceId) {
      const invoice = await this.repo.findInvoice(tenantId, input.invoiceId);
      if (!invoice) throw new NotFoundException('invoice not found in this tenant');
      if (invoice.patientId !== input.patientId) throw new BadRequestException('invoice belongs to another patient');
      totalSar = invoice.totalSar;
    }
    if (input.visitId) {
      const visit = await this.repo.findVisit(tenantId, input.visitId);
      if (!visit) throw new NotFoundException('visit not found in this tenant');
      // ICD-10 codes from the visit's structured diagnoses.
      const visitDx = (visit.diagnoses as { icd10?: string }[] | null) ?? [];
      const fromVisit = visitDx.map((d) => d.icd10).filter((x): x is string => !!x);
      if (diagnosisCodes.length === 0) diagnosisCodes = fromVisit;
    }
    if (totalSar === null) throw new BadRequestException('a claim needs an invoice (totals come from the invoice)');
    const { insurerShareSar, patientShareSar } = splitShares(totalSar, input.coveragePct);
    const count = await this.repo.countClaims(tenantId);
    const claim = await this.repo.createClaim({
      tenantId, branchId: input.branchId, patientId: input.patientId,
      visitId: input.visitId, invoiceId: input.invoiceId, coverageId: input.coverageId,
      claimNumber: nextClaimNumber(count), insurerName: input.insurerName, insurerCode: input.insurerCode,
      totalSar, insurerShareSar, patientShareSar,
      diagnosisCodes, serviceCodes: input.serviceCodes ?? [],
      authorizationRef: input.authorizationRef, providerStatus: 'NOT_CONNECTED',
    });
    const ready = claimReadyCheck({ totalSar, diagnosisCodes });
    return { ...claim, ready: ready.ready, missing: ready.missing };
  }

  async markClaimReady(tenantId: string, id: string, role: string) {
    this.requireRole(role, MUTATE_ROLES);
    const row = await this.repo.findClaim(tenantId, id);
    if (!row) throw new NotFoundException('claim not found in this tenant');
    if (row.status !== 'DRAFT') throw new BadRequestException('only a draft claim can be marked ready');
    const ready = claimReadyCheck({ totalSar: row.totalSar, diagnosisCodes: row.diagnosisCodes });
    if (!ready.ready) throw new BadRequestException(`claim is not ready — missing: ${ready.missing.join(', ')}`);
    return this.repo.updateClaim(id, { status: 'READY' });
  }

  async submitClaim(tenantId: string, id: string, role: string) {
    this.requireRole(role, [...MUTATE_ROLES, 'FINANCE']);
    const row = await this.repo.findClaim(tenantId, id);
    if (!row) throw new NotFoundException('claim not found in this tenant');
    if (row.status !== 'READY') throw new BadRequestException('only a ready claim can be submitted');
    // Queued for the live nphies route — the payer has NOT received it
    // yet. providerStatus stays NOT_CONNECTED until the clinic's live
    // nphies account is wired.
    return this.repo.updateClaim(id, { status: 'SUBMITTED', submittedAt: new Date() });
  }

  async adjudicateClaim(tenantId: string, id: string, input: { status: 'APPROVED' | 'PARTIALLY_APPROVED' | 'REJECTED' | 'PAID' | 'APPEALED'; adjudicationNotes?: string; remittanceRef?: string }, role: string) {
    this.requireRole(role, [...MUTATE_ROLES, 'FINANCE']);
    const row = await this.repo.findClaim(tenantId, id);
    if (!row) throw new NotFoundException('claim not found in this tenant');
    if (!['SUBMITTED', 'ACKNOWLEDGED'].includes(row.status)) {
      throw new BadRequestException(`only a submitted/acknowledged claim can be adjudicated (now ${row.status})`);
    }
    return this.repo.updateClaim(id, { status: input.status as never, adjudicationNotes: input.adjudicationNotes, remittanceRef: input.remittanceRef });
  }

  async listClaims(tenantId: string, branchId?: string, status?: string, patientId?: string) {
    return this.repo.findClaims(tenantId, branchId, status, patientId);
  }

  async getClaim(tenantId: string, id: string) {
    const row = await this.repo.findClaim(tenantId, id);
    if (!row) throw new NotFoundException('claim not found in this tenant');
    return row;
  }

  async dashboard(tenantId: string, branchId?: string) {
    const claims = await this.repo.findClaims(tenantId, branchId);
    const byStatus = new Map<string, { count: number; totalSar: number; insurerShareSar: number }>();
    for (const c of claims) {
      const row = byStatus.get(c.status) ?? { count: 0, totalSar: 0, insurerShareSar: 0 };
      row.count += 1;
      row.totalSar += c.totalSar;
      row.insurerShareSar += c.insurerShareSar;
      byStatus.set(c.status, row);
    }
    const outstanding = claims.filter((c) => ['SUBMITTED', 'ACKNOWLEDGED', 'APPROVED', 'PARTIALLY_APPROVED'].includes(c.status));
    return {
      totalClaims: claims.length,
      byStatus: [...byStatus.entries()].map(([status, r]) => ({ status, ...r })),
      outstandingInsurerShareSar: outstanding.reduce((a, c) => a + c.insurerShareSar, 0),
      paidInsurerShareSar: claims.filter((c) => c.status === 'PAID').reduce((a, c) => a + c.insurerShareSar, 0),
      rejectedCount: claims.filter((c) => c.status === 'REJECTED').length,
    };
  }
}
