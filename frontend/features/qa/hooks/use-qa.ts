// QA feature hooks — UI logic only. Components get their data from
// these hooks; they never fetch or call useQuery themselves.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { qaApi } from '../api/qa.api';

export function useQaDefaultForm() {
  return useQuery({ queryKey: ['qa-default-form'], queryFn: () => qaApi.defaultForm() });
}
export function useQaEvaluations(branchId?: string, status?: string) {
  return useQuery({ queryKey: ['qa-evaluations', branchId, status], queryFn: () => qaApi.evaluations(branchId, status) });
}
export function useQaEvaluation(id: string) {
  return useQuery({ queryKey: ['qa-evaluation', id], queryFn: () => qaApi.evaluation(id) });
}
export function useCreateEvaluation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: qaApi.createEvaluation,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['qa-evaluations'] }); qc.invalidateQueries({ queryKey: ['qa-review-inbox'] }); },
  });
}
export function useUpdateEvaluation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Parameters<typeof qaApi.updateEvaluation>[1] }) => qaApi.updateEvaluation(id, body),
    onSuccess: (_d, v) => { qc.invalidateQueries({ queryKey: ['qa-evaluations'] }); qc.invalidateQueries({ queryKey: ['qa-evaluation', v.id] }); qc.invalidateQueries({ queryKey: ['qa-dashboard'] }); },
  });
}
export function useQaSuggest(conversationId?: string) {
  return useQuery({ queryKey: ['qa-suggest', conversationId], queryFn: () => qaApi.suggest(conversationId!), enabled: !!conversationId });
}
export function useQaReviewInbox(branchId?: string) {
  return useQuery({ queryKey: ['qa-review-inbox', branchId], queryFn: () => qaApi.reviewInbox(branchId) });
}
export function useQaSampling() {
  return useQuery({ queryKey: ['qa-sampling'], queryFn: () => qaApi.sampling() });
}
export function useSetSampling() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: qaApi.setSampling, onSuccess: () => qc.invalidateQueries({ queryKey: ['qa-sampling'] }) });
}
export function useQaDashboard(branchId?: string) {
  return useQuery({ queryKey: ['qa-dashboard', branchId], queryFn: () => qaApi.dashboard(branchId) });
}
export function useQaFlags(branchId?: string, status?: string) {
  return useQuery({ queryKey: ['qa-flags', branchId, status], queryFn: () => qaApi.flags(branchId, status) });
}
export function useCreateFlag() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: qaApi.createFlag, onSuccess: () => qc.invalidateQueries({ queryKey: ['qa-flags'] }) });
}
export function useSetFlagStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => qaApi.setFlagStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['qa-flags'] }),
  });
}
