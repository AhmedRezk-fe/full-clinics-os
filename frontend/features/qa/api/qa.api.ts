// QA feature API — Backend calls only (via shared apiRequest).
// No fetch here, no UI here.
import { apiRequest } from '@/lib/api';
import type { QaDashboard, QaEvaluation, QaFlag, QaForm, QaReviewInboxData, QaSampling, QaSuggestion } from '../types/qa.types';

const q = (params: Record<string, string | undefined>) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined) as [string, string][]).toString();
  return s ? `?${s}` : '';
};

export const qaApi = {
  forms: () => apiRequest<QaForm[]>('/qa/forms'),
  defaultForm: () => apiRequest<QaForm>('/qa/forms/default'),
  createForm: (body: { name: string; description?: string; passMark?: number; isDefault?: boolean }) =>
    apiRequest<QaForm>('/qa/forms', { method: 'POST', body: JSON.stringify(body) }),
  addCriterion: (formId: string, body: { key: string; label: string; labelEn?: string; kind: 'YES_NO' | 'SCALE_1_5'; weight?: number; isCritical?: boolean; sortOrder?: number }) =>
    apiRequest('/qa/forms/' + formId + '/criteria', { method: 'POST', body: JSON.stringify(body) }),
  evaluations: (branchId?: string, status?: string) => apiRequest<QaEvaluation[]>(`/qa/evaluations${q({ branchId, status })}`),
  evaluation: (id: string) => apiRequest<QaEvaluation>(`/qa/evaluations/${id}`),
  createEvaluation: (body: { branchId: string; conversationId?: string; subjectType?: 'CONVERSATION' | 'CALL'; subjectRef?: string; formId?: string }) =>
    apiRequest<QaEvaluation>('/qa/evaluations', { method: 'POST', body: JSON.stringify(body) }),
  updateEvaluation: (id: string, body: { answers?: { criterionId: string; value?: number; na?: boolean; comment?: string }[]; notes?: string; status?: string }) =>
    apiRequest<QaEvaluation>(`/qa/evaluations/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  suggest: (conversationId: string) => apiRequest<QaSuggestion>(`/qa/suggest/${conversationId}`),
  reviewInbox: (branchId?: string) => apiRequest<QaReviewInboxData>(`/qa/review-inbox${q({ branchId })}`),
  sampling: () => apiRequest<QaSampling>('/qa/sampling'),
  setSampling: (body: { samplePercent: number; maxPerDay: number; channels?: string[] }) =>
    apiRequest<QaSampling>('/qa/sampling', { method: 'PATCH', body: JSON.stringify(body) }),
  dashboard: (branchId?: string, from?: string, to?: string) => apiRequest<QaDashboard>(`/qa/dashboard${q({ branchId, from, to })}`),
  flags: (branchId?: string, status?: string) => apiRequest<QaFlag[]>(`/qa/flags${q({ branchId, status })}`),
  createFlag: (body: { branchId: string; conversationId?: string; category: string; flag: string; detail?: string }) =>
    apiRequest<QaFlag>('/qa/flags', { method: 'POST', body: JSON.stringify(body) }),
  setFlagStatus: (id: string, status: string) => apiRequest<QaFlag>(`/qa/flags/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
};
