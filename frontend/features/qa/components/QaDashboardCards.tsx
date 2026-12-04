// QA dashboard cards — UI only, no fetch, no useQuery.
// Worst conversations show patient name + channel, never raw ids;
// per-agent shows the handler's name, never a user id.
import { t } from '@/lib/i18n';
import type { QaDashboard } from '../types/qa.types';

export function QaDashboardCards({ dashboard }: { dashboard: QaDashboard }) {
  const cells: [string, string][] = [
    [t('qa.average_score'), dashboard.averageScore === null ? '—' : `${dashboard.averageScore}%`],
    [t('qa.pass_rate'), dashboard.passRate === null ? '—' : `${dashboard.passRate}%`],
    [t('qa.evaluated'), String(dashboard.evaluatedCount)],
    [t('qa.passed'), String(dashboard.passedCount)],
    [t('qa.auto_failed'), String(dashboard.autoFailedCount)],
    [t('qa.open_flags'), String(dashboard.openFlags)],
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {cells.map(([label, value]) => (
        <div key={label} className="rounded border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-xl font-bold">{value}</p>
        </div>
      ))}
      <div className="rounded border border-border bg-card p-4">
        <p className="text-sm text-muted-foreground">{t('qa.worst')}</p>
        {dashboard.worst.length === 0 && <p className="text-sm">{t('qa.empty')}</p>}
        <ul className="mt-1 flex flex-col gap-1 text-sm">
          {dashboard.worst.map((w) => (
            <li key={w.id}>
              <span className={`inline-block rounded-full px-2 py-0.5 font-bold ${w.passed ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'}`}>
                {w.scorePct ?? '—'}%
              </span>
              {' '}{w.patientName ?? '—'}{w.channel ? ` — ${w.channel}` : ''}
              {w.autoFailed ? ` — ${t('qa.auto_failed')}` : ''}
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded border border-border bg-card p-4">
        <p className="text-sm text-muted-foreground">{t('qa.per_channel')}</p>
        {dashboard.perChannel.length === 0 && <p className="text-sm">{t('qa.empty')}</p>}
        <ul className="mt-1 flex flex-col gap-1 text-sm">
          {dashboard.perChannel.map((c) => (
            <li key={c.channel}>{c.channel} — {c.averageScore}% ({c.count})</li>
          ))}
        </ul>
      </div>
      <div className="rounded border border-border bg-card p-4">
        <p className="text-sm text-muted-foreground">{t('qa.per_agent')}</p>
        {dashboard.perAgent.length === 0 && <p className="text-sm">{t('qa.empty')}</p>}
        <ul className="mt-1 flex flex-col gap-1 text-sm">
          {dashboard.perAgent.map((a) => (
            <li key={a.agent}>{a.agent} — {a.averageScore}% ({a.count})</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
