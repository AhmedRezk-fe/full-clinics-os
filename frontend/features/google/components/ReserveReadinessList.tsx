// Reserve with Google readiness checklist — UI only, no fetch.
// Readiness only: live Reserve booking needs a Google-approved
// scheduling partner; this list never claims it. Each item is a
// pass/fail badge with its detail.
import { t } from '@/lib/i18n';
import type { ReserveReadiness } from '../types/google.types';

export function ReserveReadinessList({ readiness }: { readiness: ReserveReadiness }) {
  return (
    <section className="rounded border border-border p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-bold">{t('google.readiness')}</h2>
        <span className={`inline-block rounded-full px-2 py-0.5 text-sm ${readiness.ready ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
          {readiness.ready ? t('google.ready') : t('google.not_ready')}
        </span>
        {readiness.bookingDeepLink && (
          <span className="text-sm text-muted-foreground">{t('google.booking_link')}: <code>{readiness.bookingDeepLink}</code></span>
        )}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{t('google.partner_note')}</p>
      <ul className="mt-2 flex flex-col gap-2">
        {readiness.items.map((item) => (
          <li key={item.key} className="rounded border border-border p-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-block rounded-full px-2 py-0.5 ${item.passed ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'}`}>
                {item.passed ? '✓' : '✗'}
              </span>
              <span className="font-bold">{item.label}</span>
            </div>
            <p className="mt-1 text-muted-foreground">{item.detail}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
