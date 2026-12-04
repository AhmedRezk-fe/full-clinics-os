// Finance feature types — owned by this feature only.
export interface IncomeRow {
  id?: string; source: 'INVOICE' | 'MANUAL'; invoiceId?: string | null; branchId: string;
  category: string; amountSar: number; date: string; method?: string | null; note?: string | null;
}
export interface Expense {
  id: string; branchId: string; category: string; amountSar: number; date: string;
  method?: string | null; attachmentRef?: string | null; note?: string | null;
}
export interface Commission {
  id: string; branchId: string; doctorId: string; appointmentId?: string | null; invoiceId?: string | null;
  amountSar: number; status: 'EARNED' | 'PAID'; paidAt?: string | null; note?: string | null;
}
export interface ProfitRow { incomeSar: number; expenseSar: number; profitSar: number }
export interface ProfitReport { from: string | null; to: string | null; perBranch: Record<string, ProfitRow>; total: ProfitRow }
export interface FinanceStatus { enabled: boolean }
