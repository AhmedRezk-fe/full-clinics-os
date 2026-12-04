// Finance feature hooks — UI logic only. Components get their data from
// these hooks; they never fetch or call useQuery themselves.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { financeApi } from '../api/finance.api';

export function useFinanceStatus() {
  return useQuery({ queryKey: ['finance-status'], queryFn: () => financeApi.status() });
}
export function useFinanceReport(from?: string, to?: string, branchId?: string) {
  return useQuery({ queryKey: ['finance-report', from, to, branchId], queryFn: () => financeApi.report(from, to, branchId) });
}
export function useIncome(branchId?: string) {
  return useQuery({ queryKey: ['finance-income', branchId], queryFn: () => financeApi.income(branchId) });
}
export function useExpenses(branchId?: string) {
  return useQuery({ queryKey: ['finance-expenses', branchId], queryFn: () => financeApi.expenses(branchId) });
}
export function useCommissions(branchId?: string) {
  return useQuery({ queryKey: ['finance-commissions', branchId], queryFn: () => financeApi.commissions(branchId) });
}
export function useSetFinanceEnabled() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (enabled: boolean) => financeApi.setEnabled(enabled),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['finance-status'] }),
  });
}
export function useAddIncome() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: financeApi.addIncome,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['finance-income'] }); qc.invalidateQueries({ queryKey: ['finance-report'] }); },
  });
}
export function useAddExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: financeApi.addExpense,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['finance-expenses'] }); qc.invalidateQueries({ queryKey: ['finance-report'] }); },
  });
}
export function usePayCommission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => financeApi.payCommission(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['finance-commissions'] }),
  });
}
