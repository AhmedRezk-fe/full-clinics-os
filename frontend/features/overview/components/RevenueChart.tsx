// UI only — revenue trend, last 14 days. Hand-rolled SVG bars on purpose:
// no chart library is added (sandbox npm is flaky; CSS/SVG only).
import { t } from '@/lib/i18n';
import type { OverviewDayRevenue } from '../hooks/use-overview';

export function RevenueChart({ days }: { days: OverviewDayRevenue[] }) {
  const max = Math.max(1, ...days.map((d) => d.amountSar));
  const cur = t('common.currency_sar');
  return (
    <section className="card">
      <h2 className="font-bold">{t('overview.revenue_14d')}</h2>
      <div className="mt-4 flex h-32 items-end gap-1" role="img" aria-label={t('overview.revenue_14d')}>
        {days.map((d) => (
          <div key={d.date} className="flex flex-1 flex-col items-center gap-1" title={`${d.date}: ${d.amountSar} ${cur}`}>
            <span className="text-[10px] text-muted-foreground" dir="ltr">{d.amountSar > 0 ? d.amountSar : ''}</span>
            <div className="w-full rounded-t bg-primary" style={{ height: `${Math.max(2, (d.amountSar / max) * 96)}px` }} />
            <span className="text-[10px] text-muted-foreground" dir="ltr">{d.date.slice(5)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
