// Insurance feature API — Backend calls only (via shared apiRequest).
// No fetch here, no UI here. Live nphies calls are NOT wired (see Backend).
import { apiRequest } from '@/lib/api';
import type { EligibilityCheck, InsuranceClaim, InsuranceDashboard, PatientCoverage, PriorAuthorization } from '../types/insurance.types';

const q = (params: Record<string, string | undefined>) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined) as [string, string][]).toString();
  return s ? `?${s}` : '';
};

export const insuranceApi = {
  coverages: (patientId?: string, branchId?: string) => apiRequest<PatientCoverage[]>(`/insurance/coverages${q({ patientId, branchId })}`),
  createCoverage: (body: { branchId: string; patientId: string; insurerName: string; insurerCode: string; policyNumber: string; memberId?: string; validFrom?: string; validTo?: string; status?: string }) =>
    apiRequest<PatientCoverage>('/insurance/coverages', { method: 'POST', body: JSON.stringify(body) }),
  eligibility: (patientId?: string, branchId?: string, status?: string) => apiRequest<EligibilityCheck[]>(`/insurance/eligibility${q({ patientId, branchId, status })}`),
  createEligibility: (body: { branchId: string; patientId: string; coverageId?: string; visitId?: string; purpose?: string; notes?: string }) =>
    apiRequest<EligibilityCheck>('/insurance/eligibility', { method: 'POST', body: JSON.stringify(body) }),
  confirmEligibility: (id: string, body: { status: string; responseRef?: string; benefits?: { covered?: string[]; copaySar?: number; exclusions?: string[] }; copaySar?: number; notes?: string }) =>
    apiRequest<EligibilityCheck>(`/insurance/eligibility/${id}/confirm`, { method: 'PATCH', body: JSON.stringify(body) }),
  priorAuths: (patientId?: string, branchId?: string, status?: string) => apiRequest<PriorAuthorization[]>(`/insurance/prior-auths${q({ patientId, branchId, status })}`),
  createPriorAuth: (body: { branchId: string; patientId: string; visitId?: string; coverageId?: string; serviceDescription: string; notes?: string }) =>
    apiRequest<PriorAuthorization>('/insurance/prior-auths', { method: 'POST', body: JSON.stringify(body) }),
  requestPriorAuth: (id: string) => apiRequest<PriorAuthorization>(`/insurance/prior-auths/${id}/request`, { method: 'PATCH', body: JSON.stringify({}) }),
  decidePriorAuth: (id: string, body: { status: string; authNumber?: string; notes?: string }) =>
    apiRequest<PriorAuthorization>(`/insurance/prior-auths/${id}/decide`, { method: 'PATCH', body: JSON.stringify(body) }),
  claims: (branchId?: string, status?: string, patientId?: string) => apiRequest<InsuranceClaim[]>(`/insurance/claims${q({ branchId, status, patientId })}`),
  claim: (id: string) => apiRequest<InsuranceClaim>(`/insurance/claims/${id}`),
  createClaim: (body: { branchId: string; patientId: string; visitId?: string; invoiceId?: string; coverageId?: string; insurerName: string; insurerCode: string; coveragePct: number; diagnosisCodes?: string[]; serviceCodes?: string[]; authorizationRef?: string }) =>
    apiRequest<InsuranceClaim>('/insurance/claims', { method: 'POST', body: JSON.stringify(body) }),
  readyClaim: (id: string) => apiRequest<InsuranceClaim>(`/insurance/claims/${id}/ready`, { method: 'PATCH', body: JSON.stringify({}) }),
  submitClaim: (id: string) => apiRequest<InsuranceClaim>(`/insurance/claims/${id}/submit`, { method: 'PATCH', body: JSON.stringify({}) }),
  adjudicateClaim: (id: string, body: { status: string; adjudicationNotes?: string; remittanceRef?: string }) =>
    apiRequest<InsuranceClaim>(`/insurance/claims/${id}/adjudicate`, { method: 'PATCH', body: JSON.stringify(body) }),
  dashboard: (branchId?: string) => apiRequest<InsuranceDashboard>(`/insurance/dashboard${q({ branchId })}`),
};
