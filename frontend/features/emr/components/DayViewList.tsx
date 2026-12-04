// DayViewList — pure UI: the doctor's day (appointments + patient summary).
import { t } from '@/lib/i18n';
import type { DayViewRow } from '../types/emr.types';

export function DayViewList({ rows }: { rows: DayViewRow[] }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">{t('emr.empty')}</p>;
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.appointmentId} className="rounded border p-3">
          <div className="font-bold">{r.patient.name} — {r.startsAt.slice(11, 16)}</div>
          <div className="text-sm text-muted-foreground">{r.serviceName ?? ''} — {r.status}</div>
          {r.patient.mrn && <div className="text-xs">{t('emr.mrn')}: {r.patient.mrn}</div>}
          {r.patient.allergiesCount > 0 && (
            <div className="text-xs text-red-600">{t('emr.allergies')}: {r.patient.allergiesCount}</div>
          )}
          {r.patient.lastVisitAt && <div className="text-xs">{t('emr.last_visit')}: {r.patient.lastVisitAt.slice(0, 10)}</div>}
        </li>
      ))}
    </ul>
  );
}
