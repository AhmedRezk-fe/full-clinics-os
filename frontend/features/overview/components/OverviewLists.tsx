// UI only — overview lists: today's appointments, recent conversations,
// pending actions, quick actions. Status shown as Arabic pills, never raw enums.
import Link from 'next/link';
import { t } from '@/lib/i18n';
import type { OverviewSummary } from '../hooks/use-overview';
import { statusPillClass, statusLabel } from '@/lib/status';

export function TodayList({ summary }: { summary: OverviewSummary }) {
  if (summary.todayList.length === 0) {
    return (
      <section className="card">
        <h2 className="font-bold">{t('overview.today_list')}</h2>
        <div className="empty-state">
          <p>{t('overview.empty_today')}</p>
          <Link href="/dashboard/bookings" className="btn btn-primary btn-sm">{t('overview.empty_today_cta')}</Link>
        </div>
      </section>
    );
  }
  return (
    <section className="card">
      <h2 className="font-bold">{t('overview.today_list')}</h2>
      <ul className="mt-2 flex flex-col gap-2">
        {summary.todayList.map((b) => (
          <li key={b.id} className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-bold" dir="ltr">{new Date(b.startsAt).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}</span>
            <span>{b.patient.name}</span>
            <span className="text-muted-foreground">{b.doctor.name} — {b.service.name}</span>
            <span className={`badge ${statusPillClass(b.status)}`}>{statusLabel(b.status)}</span>
          </li>
        ))}
      </ul>
      <Link href="/dashboard/bookings" className="mt-3 inline-block text-sm text-primary">{t('overview.view_all')}</Link>
    </section>
  );
}

export function RecentConversations({ summary }: { summary: OverviewSummary }) {
  return (
    <section className="card">
      <h2 className="font-bold">{t('overview.recent_conversations')}</h2>
      {summary.recentConversations.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">{t('overview.empty_conversations')}</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2">
          {summary.recentConversations.map((c) => (
            <li key={c.id}>
              <Link href="/dashboard/inbox" className="flex items-center gap-2 text-sm hover:underline">
                <span className="badge badge-info">{c.channel}</span>
                <span>{c.patient?.name ?? c.channel}</span>
                <span className={`badge ${c.status === 'OPEN' ? 'badge-success' : 'badge-muted'}`}>{c.status === 'OPEN' ? t('overview.open_conversations') : c.status}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link href="/dashboard/inbox" className="mt-3 inline-block text-sm text-primary">{t('overview.view_all')}</Link>
    </section>
  );
}

export function PendingActions({ summary }: { summary: OverviewSummary }) {
  const total = summary.unconfirmedCount + summary.unpaidCount;
  return (
    <section className="card">
      <h2 className="font-bold">{t('overview.pending')}</h2>
      {total === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">{t('overview.empty_pending')}</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2 text-sm">
          {summary.unconfirmedCount > 0 && (
            <li><Link href="/dashboard/bookings" className="hover:underline">{t('overview.unconfirmed')}: <strong dir="ltr">{summary.unconfirmedCount}</strong></Link></li>
          )}
          {summary.unpaidCount > 0 && (
            <li><Link href="/dashboard/billing" className="hover:underline">{t('overview.unpaid')}: <strong dir="ltr">{summary.unpaidCount}</strong> ({summary.unpaidAmountSar} {t('common.currency_sar')})</Link></li>
          )}
        </ul>
      )}
    </section>
  );
}

export function QuickActions() {
  return (
    <section className="card">
      <h2 className="font-bold">{t('overview.quick_actions')}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <Link href="/dashboard/bookings" className="btn btn-primary">{t('overview.new_booking')}</Link>
        <Link href="/dashboard/campaigns" className="btn">{t('overview.new_campaign')}</Link>
        <Link href="/dashboard/billing" className="btn">{t('overview.new_invoice')}</Link>
      </div>
    </section>
  );
}
