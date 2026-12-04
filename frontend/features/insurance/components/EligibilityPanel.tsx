// Eligibility checks — UI only. Confirm comes from the parent via a
// callback (hook mutation); this component never fetches. Statuses are
// translated badges; the response reference and copay are shown, never
// a fake live reply.
import { t } from '@/lib/i18n';
import type { EligibilityCheck, EligibilityStatus } from '../types/insurance.types';

const STATUS_KEY: Record<EligibilityStatus, string> = {
  PENDING: 'insurance.pending', ELIGIBLE: 'insurance.eligible',
  NOT_ELIGIBLE: 'insurance.not_eligible', ERROR: 'insurance.error_status', MANUAL: 'insurance.manual',
};

const STATUS_BADGE: Record<EligibilityStatus, string> = {
  PENDING: 'bg-muted text-muted-foreground',
  ELIGIBLE: 'bg-primary text-primary-foreground',
  NOT_ELIGIBLE: 'bg-destructive/10 text-destructive',
  ERROR: 'bg-destructive/10 text-destructive',
  MANUAL: 'bg-secondary text-secondary-foreground',
};

export function EligibilityPanel({ checks, onConfirm }: {
  checks: EligibilityCheck[];
  onConfirm: (id: string) => void;
}) {
  return (
    <section className="rounded border border-border p-4">
      <h2 className="font-bold">{t('insurance.eligibility')}</h2>
      <p className="mt-1 text-xs text-muted-foreground">{t('insurance.not_connected')}</p>
      {checks.length === 0 && <p className="mt-2 text-sm text-muted-foreground">{t('insurance.empty')}</p>}
      <ul className="mt-2 flex flex-col gap-2">
        {checks.map((c) => (
          <li key={c.id} className="rounded border border-border p-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-block rounded-full px-2 py-0.5 ${STATUS_BADGE[c.status]}`}>{t(STATUS_KEY[c.status])}</span>
              <span className="text-muted-foreground">{c.purpose}</span>
              {c.responseRef && <span>{t('insurance.response_ref')}: {c.responseRef}</span>}
              {c.copaySar !== null && c.copaySar !== undefined && <span>{t('insurance.copay')}: {c.copaySar}</span>}
              {c.checkedBy && <span className="text-muted-foreground">{t('insurance.checked_by')}: {c.checkedBy}</span>}
              <span className="text-muted-foreground">
                {new Date(c.checkedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
              </span>
            </div>
            {c.benefits?.covered && c.benefits.covered.length > 0 && (
              <p className="mt-1 text-muted-foreground">{c.benefits.covered.join('، ')}</p>
            )}
            {c.status === 'PENDING' && (
              <button type="button" className="mt-2 rounded bg-primary px-3 py-1 text-sm text-primary-foreground" onClick={() => onConfirm(c.id)}>{t('insurance.confirm')}</button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
