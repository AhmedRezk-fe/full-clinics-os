// UI only — overview stat cards row.
import Link from 'next/link';
import { t } from '@/lib/i18n';
import type { OverviewSummary } from '../hooks/use-overview';

function Stat({ label, value, sub, href }: { label: string; value: string; sub?: string; href?: string }) {
  const inner = (
    <>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-2xl font-bold" dir="ltr">{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </>
  );
  return href ? (
    <Link href={href} className="stat-card hover:border-primary">{inner}</Link>
  ) : (
    <div className="stat-card">{inner}</div>
  );
}

export function StatCards({ summary }: { summary: OverviewSummary }) {
  const cur = t('common.currency_sar');
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      <Stat label={t('overview.today_bookings')} value={String(summary.todayBookings)} sub={`${summary.confirmedToday} ${t('overview.confirmed')}`} href="/dashboard/bookings" />
      <Stat label={t('overview.revenue_today')} value={`${summary.revenueToday} ${cur}`} href="/dashboard/billing" />
      <Stat label={t('overview.revenue_month')} value={`${summary.revenueMonth} ${cur}`} href="/dashboard/billing" />
      <Stat label={t('overview.new_patients')} value={String(summary.newPatientsMonth)} sub={t('overview.new_patients_note')} href="/dashboard/emr/patients" />
      <Stat label={t('overview.open_conversations')} value={String(summary.openConversations)} href="/dashboard/inbox" />
      <Stat label={t('overview.no_show_rate')} value={`${summary.noShowRate}%`} href="/dashboard/bookings" />
    </div>
  );
}
