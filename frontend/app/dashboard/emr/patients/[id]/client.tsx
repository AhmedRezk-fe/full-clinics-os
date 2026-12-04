'use client';
// Dashboard EMR — patient file (client). Composes emr feature components
// and hooks only. Doctor-only data comes from the Backend (403 otherwise).
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { t } from '@/lib/i18n';
import {
  PatientFileView, VisitForm, GrowthChart, PhysioPlanForm, usePatientFile, useCreateVisit, useAddAllergy,
  useAddMedication, useCreatePrescription, useAddAttachment, useAddGrowth, useCreatePlan, usePlanProgress,
  allergyFormSchema, medicationFormSchema, prescriptionFormSchema, attachmentFormSchema,
  type AllergyFormValues, type MedicationFormValues, type PrescriptionFormValues, type AttachmentFormValues, type VisitFormValues,
} from '@/features/emr';

export function PatientFileClient({ patientId }: { patientId: string }) {
  const { data: file, isLoading } = usePatientFile(patientId);
  const createVisit = useCreateVisit();
  const addAllergy = useAddAllergy();
  const addMedication = useAddMedication();
  const createPrescription = useCreatePrescription();
  const addAttachment = useAddAttachment();
  const addGrowth = useAddGrowth();
  const createPlan = useCreatePlan();
  const planProgress = usePlanProgress();
  const [branchId, setBranchId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [allergyAlert, setAllergyAlert] = useState<string[]>([]);

  const allergyForm = useForm<AllergyFormValues>({ resolver: zodResolver(allergyFormSchema), defaultValues: { branchId: '', patientId, allergen: '' } });
  const medicationForm = useForm<MedicationFormValues>({ resolver: zodResolver(medicationFormSchema), defaultValues: { branchId: '', patientId, name: '' } });
  const prescriptionForm = useForm<PrescriptionFormValues>({ resolver: zodResolver(prescriptionFormSchema), defaultValues: { branchId: '', patientId, doctorId: '', items: [{ generic: '', route: 'oral', dose: '', frequency: '' }] } });
  const attachmentForm = useForm<AttachmentFormValues>({ resolver: zodResolver(attachmentFormSchema), defaultValues: { branchId: '', patientId, kind: 'LAB_RESULT', fileRef: '' } });

  if (isLoading) return <p className="p-4">{t('common.loading')}</p>;
  if (!file) return <p className="p-4">{t('emr.empty')}</p>;
  const visitDefaults: VisitFormValues = { branchId, patientId, doctorId };

  return (
    <main className="flex flex-col gap-4 p-4">
      <h1 className="text-xl font-bold">{t('emr.patient_file')}</h1>
      <PatientFileView file={file} />
      {/* Slice 4b: growth + treatment plans */}
      <section className="rounded border p-4">
        <GrowthChart
          records={file.growthRecords ?? []}
          branchId={branchId}
          patientId={patientId}
          onAdd={(v) => addGrowth.mutate({ patientId, body: v })}
        />
      </section>
      <section className="rounded border p-4">
        <h2 className="font-bold">{t('emr.plans')}</h2>
        {(file.treatmentPlans ?? []).length === 0 && <p className="text-sm text-muted-foreground">{t('emr.empty')}</p>}
        {(file.treatmentPlans ?? []).map((pl) => (
          <div key={pl.id} className="border-b py-2 text-sm">
            <div>{pl.diagnosis ?? pl.specialty} — {pl.sessionsDone}/{pl.sessionsPlanned} — {pl.status}</div>
            {pl.status === 'ACTIVE' && (
              <button onClick={() => planProgress.mutate({ planId: pl.id })} className="mt-1 rounded border px-2 py-1 text-xs">
                {t('emr.progress')} +1
              </button>
            )}
          </div>
        ))}
        {branchId && doctorId && (
          <div className="mt-3">
            <PhysioPlanForm
              defaults={{ branchId, patientId, doctorId, specialty: 'PHYSIOTHERAPY', sessionsPlanned: 0 }}
              onSubmit={(v) => createPlan.mutate(v)}
            />
          </div>
        )}
      </section>
      {allergyAlert.length > 0 && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-red-900 dark:bg-red-950 dark:text-red-100">
          {t('emr.allergy_alert')}: {allergyAlert.join(', ')}
        </div>
      )}
      <section className="rounded border p-4">
        <h2 className="font-bold">{t('emr.new_visit')}</h2>
        <div className="mb-2 flex gap-2">
          <input className="rounded border p-2" value={branchId} onChange={(e) => setBranchId(e.target.value)} placeholder={t('booking.branch_id')} />
          <input className="rounded border p-2" value={doctorId} onChange={(e) => setDoctorId(e.target.value)} placeholder={t('emr.doctor')} />
        </div>
        {branchId && doctorId ? (
          <VisitForm defaults={visitDefaults} onSubmit={(v) => createVisit.mutate(v)} />
        ) : (
          <p className="text-sm text-muted-foreground">{t('emr.empty')}</p>
        )}
      </section>
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded border p-4">
          <h2 className="font-bold">{t('emr.add_allergy')}</h2>
          <form onSubmit={allergyForm.handleSubmit((v) => addAllergy.mutate({ ...v, branchId: v.branchId || branchId }))} className="space-y-2">
            <input className="w-full rounded border p-2" placeholder={t('emr.allergen')} {...allergyForm.register('allergen')} />
            <input className="w-full rounded border p-2" placeholder={t('emr.reaction')} {...allergyForm.register('reaction')} />
            <button type="submit" className="rounded bg-primary px-4 py-2 text-primary-foreground">{t('emr.save')}</button>
          </form>
        </section>
        <section className="rounded border p-4">
          <h2 className="font-bold">{t('emr.medications')}</h2>
          <form onSubmit={medicationForm.handleSubmit((v) => addMedication.mutate({ ...v, branchId: v.branchId || branchId }))} className="space-y-2">
            <input className="w-full rounded border p-2" placeholder={t('emr.generic')} {...medicationForm.register('name')} />
            <input className="w-full rounded border p-2" placeholder={t('emr.dose')} {...medicationForm.register('dose')} />
            <button type="submit" className="rounded bg-primary px-4 py-2 text-primary-foreground">{t('emr.save')}</button>
          </form>
        </section>
        <section className="rounded border p-4">
          <h2 className="font-bold">{t('emr.new_prescription')}</h2>
          <form onSubmit={prescriptionForm.handleSubmit((v) => createPrescription.mutate(v, { onSuccess: (r) => setAllergyAlert(r.allergyAlert) }))} className="space-y-2">
            <input className="w-full rounded border p-2" placeholder={t('emr.generic')} {...prescriptionForm.register('items.0.generic')} />
            <input className="w-full rounded border p-2" placeholder={t('emr.dose')} {...prescriptionForm.register('items.0.dose')} />
            <input className="w-full rounded border p-2" placeholder={t('emr.frequency')} {...prescriptionForm.register('items.0.frequency')} />
            <button type="submit" className="rounded bg-primary px-4 py-2 text-primary-foreground">{t('emr.save')}</button>
          </form>
        </section>
        <section className="rounded border p-4">
          <h2 className="font-bold">{t('emr.add_attachment')}</h2>
          <form onSubmit={attachmentForm.handleSubmit((v) => addAttachment.mutate({ ...v, branchId: v.branchId || branchId }))} className="space-y-2">
            <select className="w-full rounded border p-2" {...attachmentForm.register('kind')}>
              <option value="LAB_RESULT">LAB_RESULT</option>
              <option value="RADIOLOGY">RADIOLOGY</option>
              <option value="PHOTO_BEFORE">PHOTO_BEFORE</option>
              <option value="PHOTO_AFTER">PHOTO_AFTER</option>
              <option value="DOCUMENT">DOCUMENT</option>
            </select>
            <input className="w-full rounded border p-2" placeholder={t('emr.file_ref')} {...attachmentForm.register('fileRef')} />
            <button type="submit" className="rounded bg-primary px-4 py-2 text-primary-foreground">{t('emr.save')}</button>
          </form>
        </section>
      </div>
    </main>
  );
}
