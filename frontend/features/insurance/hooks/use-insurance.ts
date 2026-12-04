// Insurance feature hooks — UI logic only. Components get their data
// from these hooks; they never fetch or call useQuery themselves.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { insuranceApi } from '../api/insurance.api';

export function useCoverages(patientId?: string, branchId?: string) {
  return useQuery({ queryKey: ['insurance-coverages', patientId, branchId], queryFn: () => insuranceApi.coverages(patientId, branchId) });
}
export function useCreateCoverage() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: insuranceApi.createCoverage, onSuccess: () => qc.invalidateQueries({ queryKey: ['insurance-coverages'] }) });
}
export function useEligibility(patientId?: string, branchId?: string, status?: string) {
  return useQuery({ queryKey: ['insurance-eligibility', patientId, branchId, status], queryFn: () => insuranceApi.eligibility(patientId, branchId, status) });
}
export function useCreateEligibility() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: insuranceApi.createEligibility, onSuccess: () => qc.invalidateQueries({ queryKey: ['insurance-eligibility'] }) });
}
export function useConfirmEligibility() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Parameters<typeof insuranceApi.confirmEligibility>[1] }) => insuranceApi.confirmEligibility(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['insurance-eligibility'] }),
  });
}
export function usePriorAuths(patientId?: string, branchId?: string, status?: string) {
  return useQuery({ queryKey: ['insurance-prior-auths', patientId, branchId, status], queryFn: () => insuranceApi.priorAuths(patientId, branchId, status) });
}
export function useCreatePriorAuth() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: insuranceApi.createPriorAuth, onSuccess: () => qc.invalidateQueries({ queryKey: ['insurance-prior-auths'] }) });
}
export function useRequestPriorAuth() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => insuranceApi.requestPriorAuth(id), onSuccess: () => qc.invalidateQueries({ queryKey: ['insurance-prior-auths'] }) });
}
export function useDecidePriorAuth() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Parameters<typeof insuranceApi.decidePriorAuth>[1] }) => insuranceApi.decidePriorAuth(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['insurance-prior-auths'] }),
  });
}
export function useClaims(branchId?: string, status?: string, patientId?: string) {
  return useQuery({ queryKey: ['insurance-claims', branchId, status, patientId], queryFn: () => insuranceApi.claims(branchId, status, patientId) });
}
export function useClaim(id: string) {
  return useQuery({ queryKey: ['insurance-claim', id], queryFn: () => insuranceApi.claim(id) });
}
export function useCreateClaim() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: insuranceApi.createClaim, onSuccess: () => { qc.invalidateQueries({ queryKey: ['insurance-claims'] }); qc.invalidateQueries({ queryKey: ['insurance-dashboard'] }); } });
}
export function useReadyClaim() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => insuranceApi.readyClaim(id), onSuccess: () => qc.invalidateQueries({ queryKey: ['insurance-claims'] }) });
}
export function useSubmitClaim() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => insuranceApi.submitClaim(id), onSuccess: () => qc.invalidateQueries({ queryKey: ['insurance-claims'] }) });
}
export function useAdjudicateClaim() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Parameters<typeof insuranceApi.adjudicateClaim>[1] }) => insuranceApi.adjudicateClaim(id, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['insurance-claims'] }); qc.invalidateQueries({ queryKey: ['insurance-dashboard'] }); },
  });
}
export function useInsuranceDashboard(branchId?: string) {
  return useQuery({ queryKey: ['insurance-dashboard', branchId], queryFn: () => insuranceApi.dashboard(branchId) });
}
