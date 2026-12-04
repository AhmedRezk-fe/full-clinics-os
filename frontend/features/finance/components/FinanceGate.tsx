// UI only — shown when the Finance add-on is disabled.
import Link from 'next/link';
import { t } from '@/lib/i18n';

export function FinanceGate() {
  return (
    <main className="p-4">
      <h1 className="text-xl font-bold">{t('finance.title')}</h1>
      <p className="mt-2">{t('finance.disabled_note')}</p>
      <p className="mt-1 text-sm text-muted-foreground">{t('finance.addon_price')}</p>
      <Link href="/dashboard/settings/addons" className="mt-3 inline-block rounded bg-primary px-3 py-2 text-primary-foreground">
        {t('finance.enable')}
      </Link>
    </main>
  );
}
