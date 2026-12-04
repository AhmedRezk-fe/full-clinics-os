// EMR feature API — Backend calls only (via shared apiRequest).
// No fetch here, no UI here. All routes are doctor-only (403 otherwise)
// and tenant-scoped; the patient file is never in the Knowledge Base.
import { apiRequest } from '@/lib/api';
import type { Allergy, Attachment, DayViewRow, GrowthRecord, PatientFile, Prescription, SpecialtyTemplate, TreatmentPlan, Visit } from '../types/emr.types';

export interface PatientListRow { id: string; name: string; phone: string; city: string | null; lastVisitAt: string | null }

export const emrApi = {
  // Polish slice: patients list (clinical roles only, server-enforced).
  patients: () => apiRequest<PatientListRow[]>('/emr/patients'),
  patientFile: (patientId: string) => apiRequest<PatientFile>(`/emr/patients/${patientId}/file`),
  visit: (visitId: string) => apiRequest<Visit>(`/emr/visits/${visitId}`),
  createVisit: (body: unknown) => apiRequest<Visit>('/emr/visits', { method: 'POST', body: JSON.stringify(body) }),
  updateVisit: (visitId: string, body: unknown) => apiRequest<Visit>(`/emr/visits/${visitId}`, { method: 'PATCH', body: JSON.stringify(body) }),
  signVisit: (visitId: string) => apiRequest<Visit>(`/emr/visits/${visitId}/sign`, { method: 'POST', body: JSON.stringify({}) }),
  addAllergy: (body: unknown) => apiRequest<Allergy>('/emr/allergies', { method: 'POST', body: JSON.stringify(body) }),
  addMedication: (body: unknown) => apiRequest<unknown>('/emr/medications', { method: 'POST', body: JSON.stringify(body) }),
  createPrescription: (body: unknown) => apiRequest<{ prescription: Prescription; allergyAlert: string[] }>('/emr/prescriptions', { method: 'POST', body: JSON.stringify(body) }),
  addAttachment: (body: unknown) => apiRequest<Attachment>('/emr/attachments', { method: 'POST', body: JSON.stringify(body) }),
  dayView: (doctorId: string, date: string) => apiRequest<DayViewRow[]>(`/emr/day-view?doctorId=${doctorId}&date=${date}`),
  // Slice 4b: specialty templates / treatment plans / growth.
  templates: (specialty?: string) => apiRequest<SpecialtyTemplate[]>(`/emr/templates${specialty ? `?specialty=${specialty}` : ''}`),
  createTemplate: (body: unknown) => apiRequest<SpecialtyTemplate>('/emr/templates', { method: 'POST', body: JSON.stringify(body) }),
  plans: (patientId: string) => apiRequest<TreatmentPlan[]>(`/emr/patients/${patientId}/plans`),
  createPlan: (body: unknown) => apiRequest<TreatmentPlan>('/emr/plans', { method: 'POST', body: JSON.stringify(body) }),
  planProgress: (planId: string, increment = 1) => apiRequest<TreatmentPlan>(`/emr/plans/${planId}/progress`, { method: 'PATCH', body: JSON.stringify({ increment }) }),
  growth: (patientId: string) => apiRequest<GrowthRecord[]>(`/emr/patients/${patientId}/growth`),
  addGrowth: (patientId: string, body: unknown) => apiRequest<GrowthRecord>(`/emr/patients/${patientId}/growth`, { method: 'POST', body: JSON.stringify(body) }),
};
