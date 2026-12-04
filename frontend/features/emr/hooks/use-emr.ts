// EMR feature hooks — UI logic only. Components get their data from
// these hooks; they never fetch or call useQuery themselves.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { emrApi } from '../api/emr.api';

// Polish slice: patients list for the dashboard Patients page.
export function usePatients() {
  return useQuery({ queryKey: ['emr-patients'], queryFn: () => emrApi.patients() });
}
export function usePatientFile(patientId: string) {
  return useQuery({ queryKey: ['emr-file', patientId], queryFn: () => emrApi.patientFile(patientId), enabled: !!patientId });
}
export function useVisit(visitId: string) {
  return useQuery({ queryKey: ['emr-visit', visitId], queryFn: () => emrApi.visit(visitId), enabled: !!visitId });
}
export function useDayView(doctorId: string, date: string) {
  return useQuery({ queryKey: ['emr-day-view', doctorId, date], queryFn: () => emrApi.dayView(doctorId, date), enabled: !!doctorId && !!date });
}
export function useCreateVisit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: unknown) => emrApi.createVisit(body),
    onSuccess: (v) => { qc.invalidateQueries({ queryKey: ['emr-file', v.patientId] }); qc.invalidateQueries({ queryKey: ['emr-day-view'] }); },
  });
}
export function useUpdateVisit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ visitId, body }: { visitId: string; body: unknown }) => emrApi.updateVisit(visitId, body),
    onSuccess: (v) => { qc.invalidateQueries({ queryKey: ['emr-visit', v.id] }); qc.invalidateQueries({ queryKey: ['emr-file', v.patientId] }); },
  });
}
export function useSignVisit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (visitId: string) => emrApi.signVisit(visitId),
    onSuccess: (v) => { qc.invalidateQueries({ queryKey: ['emr-visit', v.id] }); qc.invalidateQueries({ queryKey: ['emr-file', v.patientId] }); },
  });
}
export function useAddAllergy() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: unknown) => emrApi.addAllergy(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['emr-file'] }),
  });
}
export function useAddMedication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: unknown) => emrApi.addMedication(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['emr-file'] }),
  });
}
export function useCreatePrescription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: unknown) => emrApi.createPrescription(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['emr-file'] }),
  });
}
export function useAddAttachment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: unknown) => emrApi.addAttachment(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['emr-file'] }),
  });
}

// ---- Slice 4b: templates / plans / growth ----
export function useTemplates(specialty?: string) {
  return useQuery({ queryKey: ['emr-templates', specialty], queryFn: () => emrApi.templates(specialty) });
}
export function useCreateTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: unknown) => emrApi.createTemplate(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['emr-templates'] }),
  });
}
export function usePlans(patientId: string) {
  return useQuery({ queryKey: ['emr-plans', patientId], queryFn: () => emrApi.plans(patientId), enabled: !!patientId });
}
export function useCreatePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: unknown) => emrApi.createPlan(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['emr-plans'] }),
  });
}
export function usePlanProgress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, increment }: { planId: string; increment?: number }) => emrApi.planProgress(planId, increment),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['emr-plans'] }); qc.invalidateQueries({ queryKey: ['emr-file'] }); },
  });
}
export function useGrowth(patientId: string) {
  return useQuery({ queryKey: ['emr-growth', patientId], queryFn: () => emrApi.growth(patientId), enabled: !!patientId });
}
export function useAddGrowth() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ patientId, body }: { patientId: string; body: unknown }) => emrApi.addGrowth(patientId, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['emr-growth'] }); qc.invalidateQueries({ queryKey: ['emr-file'] }); },
  });
}
