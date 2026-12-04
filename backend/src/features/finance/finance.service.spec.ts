import { FinanceService, aggregateProfit, calcCommission, profitSummary } from './finance.service';

function mockRepo(overrides: Record<string, unknown> = {}) {
  return {
    financeFlag: jest.fn(), setFinanceEnabled: jest.fn(),
    findUserByEmail: jest.fn(), findDoctor: jest.fn(),
    findManualIncome: jest.fn(), createIncomeEntry: jest.fn(),
    findPaymentsInRange: jest.fn(), findRefundsInRange: jest.fn(),
    findExpenses: jest.fn(), createExpense: jest.fn(),
    findCommissions: jest.fn(), findCommission: jest.fn(),
    createCommission: jest.fn(), markCommissionPaid: jest.fn(),
    ...overrides,
  } as any;
}

describe('calcCommission (pure)', () => {
  it('rounds: 1000 SAR at 10% = 100, 333 at 15% = 50', () => {
    expect(calcCommission(1000, 10)).toBe(100);
    expect(calcCommission(333, 15)).toBe(50);
    expect(calcCommission(0, 20)).toBe(0);
  });
  it('rejects percent outside 0-100', () => {
    expect(() => calcCommission(1000, 101)).toThrow();
    expect(() => calcCommission(1000, -1)).toThrow();
  });
});

describe('profitSummary + aggregateProfit (pure)', () => {
  it('profit = income - expenses', () => {
    expect(profitSummary(5000, 3200)).toEqual({ incomeSar: 5000, expenseSar: 3200, profitSar: 1800 });
  });
  it('aggregates per branch and totals, money never mixed in the math', () => {
    const { perBranch, total } = aggregateProfit(
      [{ branchId: 'ruh', amountSar: 5000 }, { branchId: 'jed', amountSar: 3000 }],
      [{ branchId: 'ruh', amountSar: 2000 }, { branchId: 'jed', amountSar: 4000 }],
    );
    expect(perBranch.ruh).toEqual({ incomeSar: 5000, expenseSar: 2000, profitSar: 3000 });
    expect(perBranch.jed).toEqual({ incomeSar: 3000, expenseSar: 4000, profitSar: -1000 });
    expect(total).toEqual({ incomeSar: 8000, expenseSar: 6000, profitSar: 2000 });
  });
});

describe('finance add-on gate', () => {
  it('listIncome 404s when the add-on is disabled', async () => {
    const repo = mockRepo();
    repo.financeFlag.mockResolvedValue({ financeEnabled: false });
    const svc = new FinanceService(repo);
    await expect(svc.listIncome('t1')).rejects.toThrow('finance add-on is not enabled');
    expect(repo.findManualIncome).not.toHaveBeenCalled();
  });
  it('status() reports the flag without gating', async () => {
    const repo = mockRepo();
    repo.financeFlag.mockResolvedValue({ financeEnabled: false });
    const svc = new FinanceService(repo);
    await expect(svc.status('t1')).resolves.toEqual({ enabled: false });
  });
  it('setEnabled refuses non-owner/admin roles', async () => {
    const repo = mockRepo();
    const svc = new FinanceService(repo);
    await expect(svc.setEnabled('t1', true, 'RECEPTIONIST')).rejects.toThrow('only owner/admin');
    expect(repo.setFinanceEnabled).not.toHaveBeenCalled();
  });
});

describe('listIncome — auto invoice income is net of refunds', () => {
  it('payments 230 - refund 30 = 200 auto income + manual entries', async () => {
    const repo = mockRepo();
    repo.financeFlag.mockResolvedValue({ financeEnabled: true });
    repo.findManualIncome.mockResolvedValue([{ id: 'm1', branchId: 'b1', category: 'products', amountSar: 150, date: new Date('2026-12-02') }]);
    repo.findPaymentsInRange.mockResolvedValue([{ invoiceId: 'inv1', branchId: 'b1', amountSar: 230, createdAt: new Date('2026-12-01') }]);
    repo.findRefundsInRange.mockResolvedValue([{ invoiceId: 'inv1', branchId: 'b1', amountSar: 30, createdAt: new Date('2026-12-01') }]);
    const svc = new FinanceService(repo);
    const rows = await svc.listIncome('t1');
    const auto = rows.find((r: any) => r.source === 'INVOICE');
    expect(auto).toBeDefined();
    expect(auto!.amountSar).toBe(200);
    const manual = rows.find((r: any) => r.source === 'MANUAL');
    expect(manual).toBeDefined();
    expect(manual!.amountSar).toBe(150);
  });
  it('a fully-refunded invoice contributes zero auto income', async () => {
    const repo = mockRepo();
    repo.financeFlag.mockResolvedValue({ financeEnabled: true });
    repo.findManualIncome.mockResolvedValue([]);
    repo.findPaymentsInRange.mockResolvedValue([{ invoiceId: 'inv1', branchId: 'b1', amountSar: 100, createdAt: new Date('2026-12-01') }]);
    repo.findRefundsInRange.mockResolvedValue([{ invoiceId: 'inv1', branchId: 'b1', amountSar: 100, createdAt: new Date('2026-12-01') }]);
    const svc = new FinanceService(repo);
    expect(await svc.listIncome('t1')).toEqual([]);
  });
});

describe('listCommissions — doctor sees only their own rows', () => {
  it('DOCTOR role is scoped to their linked doctorId', async () => {
    const repo = mockRepo();
    repo.financeFlag.mockResolvedValue({ financeEnabled: true });
    repo.findUserByEmail.mockResolvedValue({ id: 'u1', doctorId: 'd1', role: 'DOCTOR' });
    repo.findCommissions.mockResolvedValue([{ id: 'c1', doctorId: 'd1' }]);
    const svc = new FinanceService(repo);
    await svc.listCommissions('t1', { userId: 'u1', email: 'dr@clinic.sa', role: 'DOCTOR' });
    expect(repo.findCommissions).toHaveBeenCalledWith('t1', undefined, 'd1');
  });
  it('DOCTOR with no linked doctor account sees nothing', async () => {
    const repo = mockRepo();
    repo.financeFlag.mockResolvedValue({ financeEnabled: true });
    repo.findUserByEmail.mockResolvedValue({ id: 'u1', doctorId: null, role: 'DOCTOR' });
    const svc = new FinanceService(repo);
    expect(await svc.listCommissions('t1', { userId: 'u1', email: 'dr@clinic.sa', role: 'DOCTOR' })).toEqual([]);
    expect(repo.findCommissions).not.toHaveBeenCalled();
  });
  it('OWNER sees all commissions (no doctor filter)', async () => {
    const repo = mockRepo();
    repo.financeFlag.mockResolvedValue({ financeEnabled: true });
    repo.findCommissions.mockResolvedValue([]);
    const svc = new FinanceService(repo);
    await svc.listCommissions('t1', { userId: 'u1', email: 'owner@clinic.sa', role: 'OWNER' });
    expect(repo.findCommissions).toHaveBeenCalledWith('t1', undefined, undefined);
  });
});

describe('recordCommission / markCommissionPaid', () => {
  it('refuses a doctor from another branch', async () => {
    const repo = mockRepo();
    repo.financeFlag.mockResolvedValue({ financeEnabled: true });
    repo.findDoctor.mockResolvedValue({ id: 'd1', branchId: 'b-other' });
    const svc = new FinanceService(repo);
    await expect(svc.recordCommission('t1', { branchId: 'b1', doctorId: 'd1', amountSar: 100 })).rejects.toThrow('another branch');
  });
  it('markCommissionPaid refuses an already-paid row', async () => {
    const repo = mockRepo();
    repo.financeFlag.mockResolvedValue({ financeEnabled: true });
    repo.findCommission.mockResolvedValue({ id: 'c1', status: 'PAID' });
    const svc = new FinanceService(repo);
    await expect(svc.markCommissionPaid('t1', 'c1')).rejects.toThrow('already paid');
  });
});
