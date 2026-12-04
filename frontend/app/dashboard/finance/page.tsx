'use client';
// Dashboard Finance page — composes finance feature components only.
// Visible only when the add-on is enabled; otherwise FinanceGate.
import { useState } from 'react';
import { t } from '@/lib/i18n';
import { CommissionList, ExpenseForm, FinanceGate, FinanceReport, IncomeForm, useCommissions, useExpenses, useFinanceReport, useFinanceStatus, useIncome } from '@/features/finance';

export default function FinancePage() {
  const [branchId, setBranchId] = useState('');
  const { data: status, isLoading } = useFinanceStatus();
  const { data: report } = useFinanceReport(undefined, undefined, branchId || undefined);
  const { data: income = [] } = useIncome(branchId || undefined);
  const { data: expenses = [] } = useExpenses(branchId || undefined);
  const { data: commissions = [] } = useCommissions(branchId || undefined);
  if (isLoading) return <p className="p-4">{t('common.loading')}</p>;
  if (!status?.enabled) return <FinanceGate />;
  return (
    <main className="flex flex-col gap-4 p-4">
      <h1 className="text-xl font-bold">{t('finance.title')}</h1>
      <label className="text-sm">{t('finance.branch')}
        <input className="ml-2 rounded border border-border bg-background p-2" value={branchId} onChange={(e) => setBranchId(e.target.value)} placeholder={t('booking.branch_id')} />
      </label>
      {report && <FinanceReport report={report} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <IncomeForm branchId={branchId} />
        <ExpenseForm branchId={branchId} />
      </div>
      <section className="rounded border border-border p-4">
        <h2 className="font-bold">{t('finance.income')} ({t('finance.auto_invoice')} + {t('finance.manual')})</h2>
        {income.length === 0 && <p className="text-sm text-muted-foreground">{t('finance.empty')}</p>}
        <ul className="mt-2 flex flex-col gap-1 text-sm">
          {income.map((r, i) => <li key={r.id ?? `auto-${i}`}>{r.category} — {r.amountSar} {t('common.currency_sar')} ({r.source === 'INVOICE' ? t('finance.auto_invoice') : t('finance.manual')})</li>)}
        </ul>
      </section>
      <section className="rounded border border-border p-4">
        <h2 className="font-bold">{t('finance.expenses')}</h2>
        {expenses.length === 0 && <p className="text-sm text-muted-foreground">{t('finance.empty')}</p>}
        <ul className="mt-2 flex flex-col gap-1 text-sm">
          {expenses.map((e) => <li key={e.id}>{e.category} — {e.amountSar} {t('common.currency_sar')}</li>)}
        </ul>
      </section>
      <CommissionList commissions={commissions} />
    </main>
  );
}
