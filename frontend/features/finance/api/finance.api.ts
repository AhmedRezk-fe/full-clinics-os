// Finance feature API — Backend calls only (via shared apiRequest).
// No fetch here, no UI here. All routes 404 when the add-on is disabled.
import { apiRequest } from '@/lib/api';
import type { Commission, Expense, FinanceStatus, IncomeRow, ProfitReport } from '../types/finance.types';

const q = (params: Record<string, string | undefined>) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined) as [string, string][]).toString();
  return s ? `?${s}` : '';
};

export const financeApi = {
  status: () => apiRequest<FinanceStatus>('/finance/status'),
  setEnabled: (enabled: boolean) => apiRequest<{ financeEnabled: boolean }>('/finance/enabled', { method: 'PATCH', body: JSON.stringify({ enabled }) }),
  income: (branchId?: string, from?: string, to?: string) => apiRequest<IncomeRow[]>(`/finance/income${q({ branchId, from, to })}`),
  addIncome: (body: { branchId: string; category: string; amountSar: number; date?: string; method?: string; note?: string }) =>
    apiRequest<IncomeRow>('/finance/income', { method: 'POST', body: JSON.stringify(body) }),
  expenses: (branchId?: string, from?: string, to?: string, category?: string) => apiRequest<Expense[]>(`/finance/expenses${q({ branchId, from, to, category })}`),
  addExpense: (body: { branchId: string; category: string; amountSar: number; date?: string; method?: string; attachmentRef?: string; note?: string }) =>
    apiRequest<Expense>('/finance/expenses', { method: 'POST', body: JSON.stringify(body) }),
  commissions: (branchId?: string) => apiRequest<Commission[]>(`/finance/commissions${q({ branchId })}`),
  recordCommission: (body: { branchId: string; doctorId: string; appointmentId?: string; invoiceId?: string; amountSar: number; note?: string }) =>
    apiRequest<Commission>('/finance/commissions', { method: 'POST', body: JSON.stringify(body) }),
  payCommission: (id: string) => apiRequest<Commission>(`/finance/commissions/${id}/pay`, { method: 'POST', body: JSON.stringify({}) }),
  report: (from?: string, to?: string, branchId?: string) => apiRequest<ProfitReport>(`/finance/report${q({ from, to, branchId })}`),
};
