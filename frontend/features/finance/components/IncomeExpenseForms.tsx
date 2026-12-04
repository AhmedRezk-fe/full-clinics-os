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
    <form className="card flex flex-col gap-2" onSubmit={form.handleSubmit((v) => add.mutate(v))}>
      <h3 className="font-bold">{t('finance.add_income')}</h3>
      <input className="input" placeholder={t('finance.category')} {...form.register('category')} />
      <input type="number" className="input" placeholder={t('finance.amount')} {...form.register('amountSar', { valueAsNumber: true })} />
      <input className="input" placeholder={t('finance.note')} {...form.register('note')} />
      <button type="submit" disabled={add.isPending} className="btn btn-primary">{t('finance.add_income')}</button>
    </form>
  );
}

export function ExpenseForm({ branchId }: { branchId: string }) {
  const add = useAddExpense();
  const form = useForm<ExpenseForm>({ resolver: zodResolver(expenseFormSchema), defaultValues: { branchId, category: 'OTHER', amountSar: 0 } });
  return (
    <form className="card flex flex-col gap-2" onSubmit={form.handleSubmit((v) => add.mutate(v))}>
      <h3 className="font-bold">{t('finance.add_expense')}</h3>
      <select className="select" {...form.register('category')}>
        {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <input type="number" className="input" placeholder={t('finance.amount')} {...form.register('amountSar', { valueAsNumber: true })} />
      <input className="input" placeholder={t('finance.note')} {...form.register('note')} />
      <button type="submit" disabled={add.isPending} className="btn btn-primary">{t('finance.add_expense')}</button>
    </form>
  );
}
