// Insurance (nphies) types — mirror the Backend models.
export interface PatientCoverage {
  id: string; branchId: string; patientId: string; insurerName: string; insurerCode: string;
  policyNumber: string; memberId?: string | null; validFrom?: string | null; validTo?: string | null; status: string;
}
export type EligibilityStatus = 'PENDING' | 'ELIGIBLE' | 'NOT_ELIGIBLE' | 'ERROR' | 'MANUAL';
export interface EligibilityCheck {
  id: string; branchId: string; patientId: string; coverageId?: string | null; visitId?: string | null;
  purpose: string; status: EligibilityStatus; providerStatus: string; responseRef?: string | null;
  benefits?: { covered?: string[]; copaySar?: number; exclusions?: string[] } | null;
  copaySar?: number | null; checkedBy?: string | null; checkedAt: string; notes?: string | null;
}
export type AuthStatus = 'DRAFT' | 'REQUESTED' | 'APPROVED' | 'REJECTED' | 'EXPIRED';
export interface PriorAuthorization {
  id: string; branchId: string; patientId: string; visitId?: string | null; coverageId?: string | null;
  serviceDescription: string; status: AuthStatus; authNumber?: string | null;
  requestedAt?: string | null; decidedAt?: string | null; notes?: string | null;
}
export type ClaimStatus = 'DRAFT' | 'READY' | 'SUBMITTED' | 'ACKNOWLEDGED' | 'APPROVED' | 'PARTIALLY_APPROVED' | 'REJECTED' | 'PAID' | 'APPEALED';
export interface InsuranceClaim {
  id: string; branchId: string; patientId: string; visitId?: string | null; invoiceId?: string | null;
  coverageId?: string | null; claimNumber: string; insurerName: string; insurerCode: string;
  status: ClaimStatus; totalSar: number; insurerShareSar: number; patientShareSar: number;
  diagnosisCodes: string[]; serviceCodes: string[]; authorizationRef?: string | null;
  providerStatus: string; submittedAt?: string | null; adjudicationNotes?: string | null; remittanceRef?: string | null;
  ready?: boolean; missing?: string[];
}
export interface InsuranceDashboard {
  totalClaims: number;
  byStatus: { status: string; count: number; totalSar: number; insurerShareSar: number }[];
  outstandingInsurerShareSar: number; paidInsurerShareSar: number; rejectedCount: number;
}
