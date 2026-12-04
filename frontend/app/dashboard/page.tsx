// Dashboard overview — composes overview feature components only.
// Data is aggregated client-side from existing endpoints (bookings,
// invoices, conversations) — no new backend endpoint.
'use client';
import { t } from '@/lib/i18n';
import { PendingActions, QuickActions, RecentConversations, RevenueChart, StatCards, TodayList, useOverview } from '@/features/overview';

export default function OverviewPage() {
  const { summary, isLoading, isError } = useOverview();
  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="skeleton h-24 w-full" />
        <div className="skeleton h-32 w-full" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="skeleton h-48 w-full" />
          <div className="skeleton h-48 w-full" />
        </div>
      </div>
    );
  }
  if (isError || !summary) {
    return (
      <div className="empty-state">
        <p>{t('common.error')}</p>
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>{t('common.retry')}</button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">{t('overview.title')}</h1>
      <StatCards summary={summary} />
      <RevenueChart days={summary.dailyRevenue14} />
      <div className="grid gap-4 lg:grid-cols-2">
        <TodayList summary={summary} />
        <RecentConversations summary={summary} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <PendingActions summary={summary} />
        <QuickActions />
      </div>
    </div>
  );
}
