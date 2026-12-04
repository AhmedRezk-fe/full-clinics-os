// EMR feature API — Backend calls only (via shared apiRequest).
// No fetch here, no UI here. All routes are doctor-only (403 otherwise)
// and tenant-scoped; the patient file is never in the Knowledge Base.
import { apiRequest } from '@/lib/api';
import type { Allergy, Attachment, DayViewRow, PatientFile, Prescription, Visit } from '../types/emr.types';

export const emrApi = {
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
};
