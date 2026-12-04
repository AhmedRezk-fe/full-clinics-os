// Google sync runs — UI only, table with badges. The run is triggered
// by the parent via onRunSync (a hook mutation); this component never
// fetches. Field results are per-field badges (match / mismatch / not set).
import { t } from '@/lib/i18n';
import type { GoogleSyncRun, GoogleSyncStatus } from '../types/google.types';

const STATUS_KEY: Record<GoogleSyncStatus, string> = {
  PENDING: 'google.sync_pending', COMPLETED: 'google.sync_completed',
  FAILED: 'google.sync_failed', NOT_CONNECTED: 'google.sync_not_connected',
};

const STATUS_BADGE: Record<GoogleSyncStatus, string> = {
  PENDING: 'bg-muted text-muted-foreground',
  COMPLETED: 'bg-primary text-primary-foreground',
  FAILED: 'bg-destructive/10 text-destructive',
  NOT_CONNECTED: 'bg-muted text-muted-foreground',
};

const STATE_KEY: Record<string, string> = { MATCH: 'google.match', MISMATCH: 'google.mismatch', NOT_SET: 'google.not_set' };
const STATE_BADGE: Record<string, string> = {
  MATCH: 'bg-primary/10 text-primary',
  MISMATCH: 'bg-destructive/10 text-destructive',
  NOT_SET: 'bg-muted text-muted-foreground',
};

export function GoogleSyncRuns({ runs, onRunSync }: {
  runs: GoogleSyncRun[];
  onRunSync: () => void;
}) {
  return (
    <section className="rounded border border-border p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold">{t('google.sync_runs')}</h2>
        <button type="button" className="rounded bg-primary px-3 py-1 text-sm text-primary-foreground" onClick={onRunSync}>{t('google.run_sync')}</button>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{t('google.nap_note')}</p>
      {runs.length === 0 && <p className="mt-2 text-sm text-muted-foreground">{t('google.empty')}</p>}
      {runs.length > 0 && (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="py-2 pr-2 font-medium">{t('google.status')}</th>
                <th className="py-2 pr-2 font-medium">{t('google.date')}</th>
                <th className="py-2 pr-2 font-medium">NAP</th>
                <th className="py-2 font-medium">Note</th>
              </tr>
            </thead>
            <tbody>
              {runs.map((r) => (
                <tr key={r.id} className="border-b border-border align-top">
                  <td className="py-2 pr-2">
                    <span className={`inline-block rounded-full px-2 py-0.5 ${STATUS_BADGE[r.status]}`}>{t(STATUS_KEY[r.status])}</span>
                  </td>
                  <td className="py-2 pr-2">{new Date(r.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</td>
                  <td className="py-2 pr-2">
                    {r.fieldResults ? (
                      <span className="flex flex-wrap gap-1">
                        {r.fieldResults.map((f) => (
                          <span key={f.field} className={`inline-block rounded-full px-2 py-0.5 text-xs ${STATE_BADGE[f.state] ?? STATE_BADGE.NOT_SET}`}>
                            {f.field}: {t(STATE_KEY[f.state] ?? 'google.not_set')}
                          </span>
                        ))}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="py-2 text-muted-foreground">{r.note ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
