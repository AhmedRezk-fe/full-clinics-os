// Google feature hooks — UI logic only. Components get their data from
// these hooks; they never fetch or call useQuery themselves.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { googleApi } from '../api/google.api';

export function useConnectStatus(branchId?: string) {
  return useQuery({ queryKey: ['google-connect', branchId], queryFn: () => googleApi.connect(branchId!), enabled: !!branchId });
}
export function useGoogleConnections() {
  return useQuery({ queryKey: ['google-connections'], queryFn: () => googleApi.connections() });
}
export function useRegisterConnection() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: googleApi.registerConnection, onSuccess: () => qc.invalidateQueries({ queryKey: ['google-connections'] }) });
}
export function useUpdateConnection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Parameters<typeof googleApi.updateConnection>[1] }) => googleApi.updateConnection(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['google-connections'] }),
  });
}
export function useGoogleSyncRuns(branchId?: string) {
  return useQuery({ queryKey: ['google-sync-runs', branchId], queryFn: () => googleApi.syncRuns(branchId) });
}
export function useRunSync() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: googleApi.runSync,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['google-sync-runs'] }); qc.invalidateQueries({ queryKey: ['google-readiness'] }); },
  });
}
export function useGoogleReviews(branchId?: string) {
  return useQuery({ queryKey: ['google-reviews', branchId], queryFn: () => googleApi.reviews(branchId) });
}
export function useAddReview() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: googleApi.addReview, onSuccess: () => qc.invalidateQueries({ queryKey: ['google-reviews'] }) });
}
export function useDraftReply() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reply }: { id: string; reply: string }) => googleApi.draftReply(id, reply),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['google-reviews'] }),
  });
}
export function useReserveReadiness(branchId?: string) {
  return useQuery({ queryKey: ['google-readiness', branchId], queryFn: () => googleApi.readiness(branchId!), enabled: !!branchId });
}
