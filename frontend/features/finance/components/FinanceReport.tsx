// UI only — profit report: per-branch rows + clinic total. Props in, JSX out.
// Polish slice: shows the branch NAME (from the directory), never a raw id.
import { t } from '@/lib/i18n';
import type { ProfitReport } from '../types/finance.types';

export function FinanceReport({ report, branchNames }: { report: ProfitReport; branchNames?: Record<string, string> }) {
  const rows = Object.entries(report.perBranch);
  return (
    <section className="rounded border border-border p-4">
      <h2 className="font-bold">{t('finance.report')} — {t('finance.per_branch')}</h2>
      {rows.length === 0 && <p className="text-sm text-muted-foreground">{t('finance.empty')}</p>}
      <table className="mt-2 w-full text-sm">
        <thead>
          <tr><th className="text-start">{t('finance.branch')}</th><th>{t('finance.income')}</th><th>{t('finance.expenses')}</th><th>{t('finance.profit')}</th></tr>
        </thead>
        <tbody>
          {rows.map(([branchId, r]) => (
            <tr key={branchId}>
              <td>{branchNames?.[branchId] ?? branchId}</td>
              <td dir="ltr">{r.incomeSar} {t('common.currency_sar')}</td>
              <td dir="ltr">{r.expenseSar} {t('common.currency_sar')}</td>
              <td dir="ltr">{r.profitSar} {t('common.currency_sar')}</td>
            </tr>
          ))}
          <tr className="font-bold">
            <td>{t('finance.total')}</td><td>{report.total.incomeSar} {t('common.currency_sar')}</td><td>{report.total.expenseSar} {t('common.currency_sar')}</td><td>{report.total.profitSar} {t('common.currency_sar')}</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
