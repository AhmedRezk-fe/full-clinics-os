'use client';
// Settings → Add-ons — Finance toggle (+SAR 20-30/month).
// No payment wiring in this slice: toggling is a settings change only,
// labelled as such. Billing for the add-on lands with the subscription work.
import { t } from '@/lib/i18n';
import { useFinanceStatus, useSetFinanceEnabled } from '@/features/finance';

export default function AddonsPage() {
  const { data: status, isLoading } = useFinanceStatus();
  const toggle = useSetFinanceEnabled();
  if (isLoading) return <p className="p-4">{t('common.loading')}</p>;
  return (
    <main className="p-4">
      <h1 className="text-xl font-bold">{t('finance.addon')}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t('finance.addon_price')}</p>
      <button
        disabled={toggle.isPending}
        onClick={() => toggle.mutate(!(status?.enabled ?? false))}
        className="mt-3 rounded bg-primary px-3 py-2 text-primary-foreground"
      >
        {status?.enabled ? t('finance.disable') : t('finance.enable')}
      </button>
    </main>
  );
}
