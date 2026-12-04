// Insurance dashboard cards — UI only, no fetch, no useQuery.
import { t } from '@/lib/i18n';
import type { InsuranceDashboard } from '../types/insurance.types';

export function InsuranceDashboardCards({ dashboard }: { dashboard: InsuranceDashboard }) {
  const cells: [string, string][] = [
    [t('insurance.claims'), String(dashboard.totalClaims)],
    [t('insurance.outstanding'), `${dashboard.outstandingInsurerShareSar} ${t('common.currency_sar')}`],
    [t('insurance.paid'), `${dashboard.paidInsurerShareSar} ${t('common.currency_sar')}`],
    [t('insurance.rejected'), String(dashboard.rejectedCount)],
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-4">
      {cells.map(([label, value]) => (
        <div key={label} className="rounded border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-xl font-bold">{value}</p>
        </div>
      ))}
      <div className="rounded border border-border bg-card p-4 sm:col-span-4">
        <p className="text-sm text-muted-foreground">{t('insurance.status')}</p>
        {dashboard.byStatus.length === 0 && <p className="text-sm">{t('insurance.empty')}</p>}
        <ul className="mt-1 flex flex-wrap gap-4 text-sm">
          {dashboard.byStatus.map((s) => (
            <li key={s.status}>{s.status} — {s.count} ({s.insurerShareSar} {t('common.currency_sar')})</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
