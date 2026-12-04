// EMR feature public surface — pages import only from here.
export { emrApi } from './api/emr.api';
export { usePatients, usePatientFile, useVisit, useDayView, useCreateVisit, useUpdateVisit, useSignVisit, useAddAllergy, useAddMedication, useCreatePrescription, useAddAttachment, useTemplates, useCreateTemplate, usePlans, useCreatePlan, usePlanProgress, useGrowth, useAddGrowth } from './hooks/use-emr';
export { PatientFileView } from './components/PatientFileView';
export { ToothChart } from './components/ToothChart';
export { BodyDiagram } from './components/BodyDiagram';
export type { BodyDiagramValue } from './components/BodyDiagram';
export { PhysioPlanForm } from './components/PhysioPlanForm';
export { GrowthChart } from './components/GrowthChart';
export { VisitForm } from './components/VisitForm';
export { AllergyBanner } from './components/AllergyBanner';
export { DayViewList } from './components/DayViewList';
export { visitFormSchema, allergyFormSchema, medicationFormSchema, prescriptionFormSchema, attachmentFormSchema, templateFormSchema, planFormSchema, growthFormSchema } from './schemas/emr.schema';
export type { VisitFormValues, AllergyFormValues, MedicationFormValues, PrescriptionFormValues, AttachmentFormValues, TemplateFormValues, PlanFormValues, GrowthFormValues } from './schemas/emr.schema';
export { emrAr, emrEn } from './i18n/emr.i18n';
export type * from './types/emr.types';
