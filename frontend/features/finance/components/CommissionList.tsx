// UI only — doctor commissions (earned vs paid) + mark-as-paid action.
// A DOCTOR-role user only ever receives their own rows (Backend enforces it).
import { t } from '@/lib/i18n';
import type { Commission } from '../types/finance.types';
import { usePayCommission } from '../hooks/use-finance';

export function CommissionList({ commissions }: { commissions: Commission[] }) {
  const pay = usePayCommission();
  if (commissions.length === 0) return <p className="text-sm text-muted-foreground">{t('finance.empty')}</p>;
  return (
    <section className="rounded border border-border p-4">
      <h2 className="font-bold">{t('finance.commissions')}</h2>
      <ul className="mt-2 flex flex-col gap-2">
        {commissions.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-2 text-sm">
            <span>{c.amountSar} {t('common.currency_sar')} — {c.status === 'PAID' ? t('finance.paid') : t('finance.earned')}</span>
            {c.status === 'EARNED' && (
              <button disabled={pay.isPending} onClick={() => pay.mutate(c.id)} className="rounded bg-primary px-2 py-1 text-primary-foreground">
                {t('finance.mark_paid')}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
