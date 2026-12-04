// PatientFileView — pure UI: renders the patient file timeline.
// No fetch, no useQuery; data comes from usePatientFile via the page.
import { t } from '@/lib/i18n';
import type { PatientFile } from '../types/emr.types';
import { AllergyBanner } from './AllergyBanner';

export function PatientFileView({ file }: { file: PatientFile }) {
  const p = file.patient;
  return (
    <div className="space-y-4">
      <div className="rounded border p-4">
        <h2 className="text-lg font-bold">{p.name}</h2>
        <div className="text-sm text-muted-foreground">{p.phone}</div>
        {p.mrn && <div className="text-sm">{t('emr.mrn')}: {p.mrn}</div>}
        {p.nationalId && <div className="text-sm">{t('emr.national_id')}: {p.nationalId}</div>}
        {p.dateOfBirth && <div className="text-sm">{t('emr.dob')}: {p.dateOfBirth.slice(0, 10)}</div>}
        {p.familyHead && <div className="text-sm">{p.familyHead.name}</div>}
      </div>
      <AllergyBanner allergies={file.allergies} />
      <section className="rounded border p-4">
        <h3 className="font-bold">{t('emr.visits')}</h3>
        {file.visits.length === 0 && <p className="text-sm text-muted-foreground">{t('emr.empty')}</p>}
        {file.visits.map((v) => (
          <div key={v.id} className="border-b py-2 text-sm">
            <div>{v.assessment ?? v.subjective ?? '—'} — {v.status === 'SIGNED' ? t('emr.signed') : t('emr.draft')}</div>
            <div className="text-xs text-muted-foreground">{v.createdAt.slice(0, 10)}</div>
          </div>
        ))}
      </section>
      <section className="rounded border p-4">
        <h3 className="font-bold">{t('emr.prescriptions')}</h3>
        {file.prescriptions.length === 0 && <p className="text-sm text-muted-foreground">{t('emr.empty')}</p>}
        {file.prescriptions.map((rx) => (
          <div key={rx.id} className="border-b py-2 text-sm">
            <div>{rx.code} — {rx.items.map((i) => i.generic).join(', ')}</div>
            {rx.wasfatyReady && <div className="text-xs text-muted-foreground">{t('emr.wasfaty_ready')}</div>}
          </div>
        ))}
      </section>
      <section className="rounded border p-4">
        <h3 className="font-bold">{t('emr.attachments')}</h3>
        {file.attachments.length === 0 && <p className="text-sm text-muted-foreground">{t('emr.empty')}</p>}
        {file.attachments.map((a) => (
          <div key={a.id} className="border-b py-2 text-sm">{a.kind} — {a.fileName ?? a.fileRef}</div>
        ))}
      </section>
    </div>
  );
}
