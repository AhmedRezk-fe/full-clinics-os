// EMR feature public surface — pages import only from here.
export { emrApi } from './api/emr.api';
export { usePatientFile, useVisit, useDayView, useCreateVisit, useUpdateVisit, useSignVisit, useAddAllergy, useAddMedication, useCreatePrescription, useAddAttachment } from './hooks/use-emr';
export { PatientFileView } from './components/PatientFileView';
export { VisitForm } from './components/VisitForm';
export { AllergyBanner } from './components/AllergyBanner';
export { DayViewList } from './components/DayViewList';
export { visitFormSchema, allergyFormSchema, medicationFormSchema, prescriptionFormSchema, attachmentFormSchema } from './schemas/emr.schema';
export type { VisitFormValues, AllergyFormValues, MedicationFormValues, PrescriptionFormValues, AttachmentFormValues } from './schemas/emr.schema';
export { emrAr, emrEn } from './i18n/emr.i18n';
export type * from './types/emr.types';
