// Google feature API — Backend calls only (via shared apiRequest).
// No fetch here, no UI here. No live Google API call is made.
import { apiRequest } from '@/lib/api';
import type { ConnectStatus, GoogleConnection, GoogleReview, GoogleSyncRun, ReserveReadiness } from '../types/google.types';

const q = (params: Record<string, string | undefined>) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined) as [string, string][]).toString();
  return s ? `?${s}` : '';
};

export const googleApi = {
  connect: (branchId: string, redirectUrl?: string) =>
    apiRequest<ConnectStatus>('/google/connect', { method: 'POST', body: JSON.stringify({ branchId, redirectUrl }) }),
  connections: () => apiRequest<GoogleConnection[]>('/google/connections'),
  registerConnection: (body: { branchId: string; profileName: string; placeId?: string; accountEmail?: string; address?: string; phone?: string; hours?: Record<string, string> }) =>
    apiRequest<GoogleConnection>('/google/connections', { method: 'POST', body: JSON.stringify(body) }),
  updateConnection: (id: string, body: { profileName?: string; placeId?: string; accountEmail?: string; address?: string; phone?: string; hours?: Record<string, string> }) =>
    apiRequest<GoogleConnection>(`/google/connections/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  syncRuns: (branchId?: string) => apiRequest<GoogleSyncRun[]>(`/google/sync-runs${q({ branchId })}`),
  runSync: (body: { branchId: string; note?: string }) =>
    apiRequest<GoogleSyncRun>('/google/sync-runs', { method: 'POST', body: JSON.stringify(body) }),
  reviews: (branchId?: string) => apiRequest<GoogleReview[]>(`/google/reviews${q({ branchId })}`),
  addReview: (body: { branchId: string; reviewerName: string; rating: number; text?: string; reviewDate?: string }) =>
    apiRequest<GoogleReview>('/google/reviews', { method: 'POST', body: JSON.stringify(body) }),
  draftReply: (id: string, reply: string) =>
    apiRequest<GoogleReview>(`/google/reviews/${id}/reply`, { method: 'PATCH', body: JSON.stringify({ reply }) }),
  readiness: (branchId: string) => apiRequest<ReserveReadiness>(`/google/reserve-readiness${q({ branchId })}`),
};
