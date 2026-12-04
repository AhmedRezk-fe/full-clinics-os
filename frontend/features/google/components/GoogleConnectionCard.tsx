// Google connection card — UI only, no fetch, no useQuery.
// Status is a translated badge, never a raw enum.
import { t } from '@/lib/i18n';
import type { GoogleConnection } from '../types/google.types';

export function GoogleConnectionCard({ connection }: { connection: GoogleConnection }) {
  const connected = connection.status === 'CONNECTED_MANUAL';
  return (
    <div className="rounded border border-border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-bold">{connection.profileName ?? '—'}</span>
        <span className={`inline-block rounded-full px-2 py-0.5 ${connected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
          {t(connected ? 'google.connected_manual' : 'google.disconnected')}
        </span>
      </div>
      <ul className="mt-2 flex flex-col gap-1 text-sm text-muted-foreground">
        {connection.address && <li>{t('google.address')}: {connection.address}</li>}
        {connection.phone && <li>{t('google.phone')}: {connection.phone}</li>}
        {connection.placeId && <li>{t('google.place_id')}: {connection.placeId}</li>}
        {connection.accountEmail && <li>{connection.accountEmail}</li>}
        {connection.connectedAt && (
          <li>{t('google.date')}: {new Date(connection.connectedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</li>
        )}
      </ul>
    </div>
  );
}
