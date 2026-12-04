'use client';
// Dashboard EMR — visit detail (client): edit the SOAP draft, then sign.
// A signed visit is locked (Backend returns 422 on edit).
import { t } from '@/lib/i18n';
import { VisitForm, useVisit, useUpdateVisit, useSignVisit, type VisitFormValues } from '@/features/emr';

export function VisitClient({ visitId }: { visitId: string }) {
  const { data: visit, isLoading } = useVisit(visitId);
  const updateVisit = useUpdateVisit();
  const signVisit = useSignVisit();
  if (isLoading) return <p className="p-4">{t('common.loading')}</p>;
  if (!visit) return <p className="p-4">{t('emr.empty')}</p>;
  const defaults: VisitFormValues = {
    branchId: '', patientId: visit.patientId, doctorId: visit.doctorId,
    subjective: visit.subjective ?? undefined, objective: visit.objective ?? undefined,
    assessment: visit.assessment ?? undefined, plan: visit.plan ?? undefined,
    vitals: visit.vitals ?? undefined,
  };
  return (
    <main className="flex flex-col gap-4 p-4">
      <h1 className="text-xl font-bold">{t('emr.title')} — {visit.status === 'SIGNED' ? t('emr.signed') : t('emr.draft')}</h1>
      {visit.status === 'DRAFT' ? (
        <>
          <VisitForm defaults={defaults} onSubmit={(v) => updateVisit.mutate({ visitId, body: v })} />
          <button onClick={() => signVisit.mutate(visitId)} className="w-fit rounded bg-primary px-4 py-2 text-primary-foreground">{t('emr.sign')}</button>
        </>
      ) : (
        <div className="rounded border p-4">
          <div><strong>{t('emr.subjective')}:</strong> {visit.subjective ?? '—'}</div>
          <div><strong>{t('emr.objective')}:</strong> {visit.objective ?? '—'}</div>
          <div><strong>{t('emr.assessment')}:</strong> {visit.assessment ?? '—'}</div>
          <div><strong>{t('emr.plan')}:</strong> {visit.plan ?? '—'}</div>
          {visit.vitals?.weightKg && visit.vitals?.heightCm && (
            <div><strong>{t('emr.bmi')}:</strong> {(visit.vitals.weightKg / Math.pow(visit.vitals.heightCm / 100, 2)).toFixed(1)}</div>
          )}
        </div>
      )}
    </main>
  );
}
