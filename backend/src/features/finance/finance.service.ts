import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { FinanceRepository } from './finance.repository';

// Finance add-on (optional, +SAR 20-30/month) — business logic only.
// Income is AUTO from invoice payments (net of refunds) PLUS manual
// entries. Every row carries branch_id; money is never mixed across
// branches. A DOCTOR-role user sees only their own commission rows.

// Pure helpers — unit-tested without a DB.
export function calcCommission(amountSar: number, pct: number): number {
  if (pct < 0 || pct > 100) throw new BadRequestException('commission percent must be 0-100');
  return Math.round((amountSar * pct) / 100);
}
export interface ProfitRow { incomeSar: number; expenseSar: number; profitSar: number }
export function profitSummary(incomeSar: number, expenseSar: number): ProfitRow {
  return { incomeSar, expenseSar, profitSar: incomeSar - expenseSar };
}
/** Aggregate income/expense rows into per-branch profit + clinic total. */
export function aggregateProfit(
  income: { branchId: string; amountSar: number }[],
  expenses: { branchId: string; amountSar: number }[],
): { perBranch: Record<string, ProfitRow>; total: ProfitRow } {
  const perBranch: Record<string, ProfitRow> = {};
  const add = (branchId: string, incomeSar: number, expenseSar: number) => {
    const row = perBranch[branchId] ?? { incomeSar: 0, expenseSar: 0, profitSar: 0 };
    row.incomeSar += incomeSar;
    row.expenseSar += expenseSar;
    row.profitSar = row.incomeSar - row.expenseSar;
    perBranch[branchId] = row;
  };
  for (const r of income) add(r.branchId, r.amountSar, 0);
  for (const r of expenses) add(r.branchId, 0, r.amountSar);
  const total = Object.values(perBranch).reduce(
    (t, r) => ({ incomeSar: t.incomeSar + r.incomeSar, expenseSar: t.expenseSar + r.expenseSar, profitSar: t.profitSar + r.profitSar }),
    { incomeSar: 0, expenseSar: 0, profitSar: 0 },
  );
  return { perBranch, total };
}

export interface AuthContext { userId: string; email: string; role: string }

@Injectable()
export class FinanceService {
  constructor(private repo: FinanceRepository) {}

  async status(tenantId: string) {
    const flag = await this.repo.financeFlag(tenantId);
    return { enabled: flag?.financeEnabled ?? false };
  }

  async setEnabled(tenantId: string, enabled: boolean, role: string) {
    if (role !== 'OWNER' && role !== 'ADMIN') throw new ForbiddenException('only owner/admin can change add-ons');
    return this.repo.setFinanceEnabled(tenantId, enabled);
  }

  /** The gate: every finance route except status() calls this first.
   *  When the add-on is off, the route behaves as if it does not exist. */
  async requireEnabled(tenantId: string): Promise<void> {
    const flag = await this.repo.financeFlag(tenantId);
    if (!flag?.financeEnabled) throw new NotFoundException('finance add-on is not enabled for this clinic');
  }

  private range(from?: string, to?: string) {
    return { from: from ? new Date(from) : undefined, to: to ? new Date(to) : undefined };
  }

  /** Income = manual entries + AUTO invoice income (payments net of refunds,
   *  grouped per invoice, only when the net is positive). */
  async listIncome(tenantId: string, branchId?: string, from?: string, to?: string) {
    await this.requireEnabled(tenantId);
    const { from: f, to: t } = this.range(from, to);
    const manual = await this.repo.findManualIncome(tenantId, branchId, f, t);
    const payments = await this.repo.findPaymentsInRange(tenantId, branchId, f, t);
    const refunds = await this.repo.findRefundsInRange(tenantId, branchId, f, t);
    const netByInvoice = new Map<string, { branchId: string; amountSar: number; date: Date }>();
    for (const p of payments) {
      const row = netByInvoice.get(p.invoiceId) ?? { branchId: p.branchId, amountSar: 0, date: p.createdAt };
      row.amountSar += p.amountSar;
      if (p.createdAt > row.date) row.date = p.createdAt;
      netByInvoice.set(p.invoiceId, row);
    }
    for (const r of refunds) {
      const row = netByInvoice.get(r.invoiceId);
      if (row) row.amountSar -= r.amountSar;
    }
    const auto = [...netByInvoice.entries()]
      .filter(([, row]) => row.amountSar > 0)
      .map(([invoiceId, row]) => ({ source: 'INVOICE' as const, invoiceId, branchId: row.branchId, category: 'invoice_payment', amountSar: row.amountSar, date: row.date }));
    return [...manual.map((m) => ({ ...m, source: 'MANUAL' as const })), ...auto].sort((a, b) => +new Date(b.date) - +new Date(a.date));
  }

  async addManualIncome(tenantId: string, input: { branchId: string; category: string; amountSar: number; date?: string; method?: string; note?: string }, actor: string) {
    await this.requireEnabled(tenantId);
    return this.repo.createIncomeEntry({ tenantId, branchId: input.branchId, source: 'MANUAL', category: input.category, amountSar: input.amountSar, date: input.date ? new Date(input.date) : new Date(), method: input.method, note: input.note, recordedBy: actor });
  }

  async listExpenses(tenantId: string, branchId?: string, from?: string, to?: string, category?: string) {
    await this.requireEnabled(tenantId);
    const { from: f, to: t } = this.range(from, to);
    return this.repo.findExpenses(tenantId, branchId, f, t, category);
  }

  async addExpense(tenantId: string, input: { branchId: string; category: string; amountSar: number; date?: string; method?: string; attachmentRef?: string; note?: string }, actor: string) {
    await this.requireEnabled(tenantId);
    return this.repo.createExpense({ tenantId, branchId: input.branchId, category: input.category, amountSar: input.amountSar, date: input.date ? new Date(input.date) : new Date(), method: input.method, attachmentRef: input.attachmentRef, note: input.note, recordedBy: actor });
  }

  /** A DOCTOR sees only their own commissions (resolved via their account
   *  link User.doctorId). A doctor account with no link sees nothing. */
  async listCommissions(tenantId: string, auth: AuthContext, branchId?: string) {
    await this.requireEnabled(tenantId);
    let doctorId: string | undefined;
    if (auth.role === 'DOCTOR') {
      const user = await this.repo.findUserByEmail(tenantId, auth.email);
      if (!user?.doctorId) return [];
      doctorId = user.doctorId;
    }
    return this.repo.findCommissions(tenantId, branchId, doctorId);
  }

  async recordCommission(tenantId: string, input: { branchId: string; doctorId: string; appointmentId?: string; invoiceId?: string; amountSar: number; note?: string }) {
    await this.requireEnabled(tenantId);
    if (input.amountSar <= 0) throw new BadRequestException('commission amount must be positive');
    const doctor = await this.repo.findDoctor(tenantId, input.doctorId);
    if (!doctor) throw new NotFoundException('doctor not found in this tenant');
    if (doctor.branchId !== input.branchId) throw new BadRequestException('doctor belongs to another branch');
    return this.repo.createCommission({ tenantId, ...input });
  }

  async markCommissionPaid(tenantId: string, id: string) {
    await this.requireEnabled(tenantId);
    const row = await this.repo.findCommission(tenantId, id);
    if (!row) throw new NotFoundException('commission not found in this tenant');
    if (row.status === 'PAID') throw new BadRequestException('commission already paid');
    return this.repo.markCommissionPaid(id);
  }

  /** Profit report per branch (+ clinic total) for a date range. Income is
   *  net invoice payments + manual income; expenses are expense rows. */
  async profitReport(tenantId: string, from?: string, to?: string, branchId?: string) {
    await this.requireEnabled(tenantId);
    const { from: f, to: t } = this.range(from, to);
    const incomeRows = await this.listIncome(tenantId, branchId, from, to);
    const expenseRows = await this.repo.findExpenses(tenantId, branchId, f, t);
    const { perBranch, total } = aggregateProfit(
      incomeRows.map((r) => ({ branchId: r.branchId, amountSar: r.amountSar })),
      expenseRows.map((r) => ({ branchId: r.branchId, amountSar: r.amountSar })),
    );
    return { from: from ?? null, to: to ?? null, perBranch, total };
  }
}
