'use client';
// UI only — manual income + expense forms. Mutations live in hooks/.
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { t } from '@/lib/i18n';
import { expenseFormSchema, manualIncomeFormSchema, EXPENSE_CATEGORIES, type ExpenseForm, type ManualIncomeForm } from '../schemas/finance.schema';
import { useAddExpense, useAddIncome } from '../hooks/use-finance';

export function IncomeForm({ branchId }: { branchId: string }) {
  const add = useAddIncome();
  const form = useForm<ManualIncomeForm>({ resolver: zodResolver(manualIncomeFormSchema), defaultValues: { branchId, category: '', amountSar: 0 } });
  return (
    <form className="flex flex-col gap-2 rounded border border-border p-4" onSubmit={form.handleSubmit((v) => add.mutate(v))}>
      <h3 className="font-bold">{t('finance.add_income')}</h3>
      <input className="rounded border border-border bg-background p-2" placeholder={t('finance.category')} {...form.register('category')} />
      <input type="number" className="rounded border border-border bg-background p-2" placeholder={t('finance.amount')} {...form.register('amountSar', { valueAsNumber: true })} />
      <input className="rounded border border-border bg-background p-2" placeholder={t('finance.note')} {...form.register('note')} />
      <button type="submit" disabled={add.isPending} className="rounded bg-primary px-3 py-2 text-primary-foreground">{t('finance.add_income')}</button>
    </form>
  );
}

export function ExpenseForm({ branchId }: { branchId: string }) {
  const add = useAddExpense();
  const form = useForm<ExpenseForm>({ resolver: zodResolver(expenseFormSchema), defaultValues: { branchId, category: 'OTHER', amountSar: 0 } });
  return (
    <form className="flex flex-col gap-2 rounded border border-border p-4" onSubmit={form.handleSubmit((v) => add.mutate(v))}>
      <h3 className="font-bold">{t('finance.add_expense')}</h3>
      <select className="rounded border border-border bg-background p-2" {...form.register('category')}>
        {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <input type="number" className="rounded border border-border bg-background p-2" placeholder={t('finance.amount')} {...form.register('amountSar', { valueAsNumber: true })} />
      <input className="rounded border border-border bg-background p-2" placeholder={t('finance.note')} {...form.register('note')} />
      <button type="submit" disabled={add.isPending} className="rounded bg-primary px-3 py-2 text-primary-foreground">{t('finance.add_expense')}</button>
    </form>
  );
}
