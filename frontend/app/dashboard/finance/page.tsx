// Dashboard Finance page — composes finance feature components only.
// Visible only when the add-on is enabled; otherwise FinanceGate.
// Polish slice: branch filter is a dropdown of branch NAMES (never a raw
// id), the report shows branch names, and the income/expense forms remount
// on branch change so they always submit the selected branch (the old
// forms kept the first branchId in defaultValues forever).
'use client';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { t } from '@/lib/i18n';
import { CommissionList, ExpenseForm, FinanceGate, FinanceReport, IncomeForm, useCommissions, useExpenses, useFinanceReport, useFinanceStatus, useIncome } from '@/features/finance';

export default function FinancePage() {
  const [branchId, setBranchId] = useState('');
  const { data: status, isLoading } = useFinanceStatus();
  const { data: report } = useFinanceReport(undefined, undefined, branchId || undefined);
  const { data: income = [] } = useIncome(branchId || undefined);
  const { data: expenses = [] } = useExpenses(branchId || undefined);
  const { data: commissions = [] } = useCommissions(branchId || undefined);
  const { data: directory } = useQuery({ queryKey: ['directory'], queryFn: api.directory });
  const branchNames = useMemo(() => Object.fromEntries((directory?.branches ?? []).map((b) => [b.id, b.name])), [directory]);
  // The forms require a branch: when "all" is selected they use the first branch.
  const formBranchId = branchId || directory?.branches[0]?.id || '';
  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="skeleton h-8 w-48" />
        <div className="skeleton h-32 w-full" />
        <div className="grid gap-4 sm:grid-cols-2"><div className="skeleton h-40 w-full" /><div className="skeleton h-40 w-full" /></div>
      </div>
    );
  }
  if (!status?.enabled) return <FinanceGate />;
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">{t('finance.title')}</h1>
      <label className="text-sm">{t('finance.branch')}
        <select className="select mt-1 max-w-xs" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
          <option value="">{t('common.all')}</option>
          {(directory?.branches ?? []).map((br) => <option key={br.id} value={br.id}>{br.name} — {br.city}</option>)}
        </select>
      </label>
      {report && <FinanceReport report={report} branchNames={branchNames} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <IncomeForm key={`income-${formBranchId}`} branchId={formBranchId} />
        <ExpenseForm key={`expense-${formBranchId}`} branchId={formBranchId} />
      </div>
      <section className="card">
        <h2 className="font-bold">{t('finance.income')} ({t('finance.auto_invoice')} + {t('finance.manual')})</h2>
        {income.length === 0 && <p className="text-sm text-muted-foreground">{t('finance.empty')}</p>}
        <ul className="mt-2 flex flex-col gap-1 text-sm">
          {income.map((r, i) => <li key={r.id ?? `auto-${i}`}>{r.category} — <span dir="ltr">{r.amountSar} {t('common.currency_sar')}</span> ({r.source === 'INVOICE' ? t('finance.auto_invoice') : t('finance.manual')})</li>)}
        </ul>
      </section>
      <section className="card">
        <h2 className="font-bold">{t('finance.expenses')}</h2>
        {expenses.length === 0 && <p className="text-sm text-muted-foreground">{t('finance.empty')}</p>}
        <ul className="mt-2 flex flex-col gap-1 text-sm">
          {expenses.map((e) => <li key={e.id}>{e.category} — <span dir="ltr">{e.amountSar} {t('common.currency_sar')}</span></li>)}
        </ul>
      </section>
      <CommissionList commissions={commissions} />
    </div>
  );
}
