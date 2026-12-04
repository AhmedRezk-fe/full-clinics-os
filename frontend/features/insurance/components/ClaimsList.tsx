// Claims list — UI only, table with badges. Actions come from the
// parent via callbacks (hook mutations); this component never fetches.
// Statuses are translated badges, never raw enum text.
import { t } from '@/lib/i18n';
import type { ClaimStatus, InsuranceClaim } from '../types/insurance.types';

const STATUS_KEY: Record<ClaimStatus, string> = {
  DRAFT: 'insurance.claim_draft', READY: 'insurance.claim_ready',
  SUBMITTED: 'insurance.claim_submitted', ACKNOWLEDGED: 'insurance.claim_acknowledged',
  APPROVED: 'insurance.claim_approved', PARTIALLY_APPROVED: 'insurance.claim_partially_approved',
  REJECTED: 'insurance.claim_rejected', PAID: 'insurance.claim_paid', APPEALED: 'insurance.claim_appealed',
};

const STATUS_BADGE: Record<ClaimStatus, string> = {
  DRAFT: 'bg-muted text-muted-foreground',
  READY: 'bg-primary/10 text-primary',
  SUBMITTED: 'bg-primary/10 text-primary',
  ACKNOWLEDGED: 'bg-secondary text-secondary-foreground',
  APPROVED: 'bg-primary text-primary-foreground',
  PARTIALLY_APPROVED: 'bg-secondary text-secondary-foreground',
  REJECTED: 'bg-destructive/10 text-destructive',
  PAID: 'bg-primary text-primary-foreground',
  APPEALED: 'bg-destructive/10 text-destructive',
};

export function ClaimsList({ claims, onReady, onSubmit }: {
  claims: InsuranceClaim[];
  onReady: (id: string) => void;
  onSubmit: (id: string) => void;
}) {
  if (claims.length === 0) return <p className="text-sm text-muted-foreground">{t('insurance.empty')}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground">
            <th className="py-2 pr-2 font-medium">{t('insurance.claim_number')}</th>
            <th className="py-2 pr-2 font-medium">{t('insurance.insurer')}</th>
            <th className="py-2 pr-2 font-medium">{t('insurance.status')}</th>
            <th className="py-2 pr-2 font-medium">{t('insurance.total')}</th>
            <th className="py-2 pr-2 font-medium">{t('insurance.insurer_share')}</th>
            <th className="py-2 pr-2 font-medium">{t('insurance.patient_share')}</th>
            <th className="py-2 font-medium"><span className="sr-only">actions</span></th>
          </tr>
        </thead>
        <tbody>
          {claims.map((c) => (
            <tr key={c.id} className="border-b border-border align-top">
              <td className="py-2 pr-2 font-bold">{c.claimNumber}</td>
              <td className="py-2 pr-2">{c.insurerName}</td>
              <td className="py-2 pr-2">
                <span className={`inline-block rounded-full px-2 py-0.5 ${STATUS_BADGE[c.status]}`}>{t(STATUS_KEY[c.status])}</span>
                {c.providerStatus === 'NOT_CONNECTED' && (
                  <span className="ml-1 text-xs text-muted-foreground">NOT_CONNECTED</span>
                )}
              </td>
              <td className="py-2 pr-2">{c.totalSar} {t('common.currency_sar')}</td>
              <td className="py-2 pr-2">{c.insurerShareSar} {t('common.currency_sar')}</td>
              <td className="py-2 pr-2">{c.patientShareSar} {t('common.currency_sar')}</td>
              <td className="py-2">
                <span className="flex flex-wrap gap-2">
                  {c.status === 'DRAFT' && (
                    <button type="button" className="rounded border border-border px-3 py-1" onClick={() => onReady(c.id)}>{t('insurance.ready')}</button>
                  )}
                  {c.status === 'READY' && (
                    <button type="button" className="rounded bg-primary px-3 py-1 text-primary-foreground" onClick={() => onSubmit(c.id)}>{t('insurance.submit')}</button>
                  )}
                </span>
                {c.status === 'DRAFT' && c.providerStatus === 'NOT_CONNECTED' && (
                  <span className="mt-1 block text-xs text-muted-foreground">{t('insurance.queued_note')}</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
