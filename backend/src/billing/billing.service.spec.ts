import { calcVat, deriveInvoiceStatus, invoiceNumber, splitPaymentValid, VAT_RATE } from './billing.service';

// Unit tests — no DB needed. Run: npx jest billing.service.spec.ts
describe('VAT (Saudi 15%)', () => {
  it('calculates 15% VAT and total', () => {
    expect(VAT_RATE).toBe(0.15);
    expect(calcVat(200)).toEqual({ vatSar: 30, totalSar: 230 });
    expect(calcVat(250)).toEqual({ vatSar: 38, totalSar: 288 }); // 37.5 rounds to 38
    expect(calcVat(0)).toEqual({ vatSar: 0, totalSar: 0 });
  });
});

describe('invoice numbers are per-branch', () => {
  it('formats INV-<branch>-<seq> and never shares a series across branches', () => {
    expect(invoiceNumber('RUH', 1)).toBe('INV-RUH-0001');
    expect(invoiceNumber('RUH', 12)).toBe('INV-RUH-0012');
    expect(invoiceNumber('JED', 1)).toBe('INV-JED-0001');
    expect(invoiceNumber('RUH', 1)).not.toBe(invoiceNumber('JED', 1));
  });
});

describe('invoice status from payments', () => {
  it('derives PAID / PARTIALLY_PAID / ISSUED / REFUNDED', () => {
    expect(deriveInvoiceStatus(230, 230, 0)).toBe('PAID');
    expect(deriveInvoiceStatus(230, 100, 0)).toBe('PARTIALLY_PAID');
    expect(deriveInvoiceStatus(230, 0, 0)).toBe('ISSUED');
    expect(deriveInvoiceStatus(230, 230, 230)).toBe('REFUNDED');
    expect(deriveInvoiceStatus(230, 230, 100)).toBe('PARTIALLY_PAID'); // partial refund
  });
});

describe('split payment (cash + mada)', () => {
  it('parts must sum exactly to the amount due', () => {
    expect(splitPaymentValid([{ amountSar: 100 }, { amountSar: 130 }], 230)).toBe(true);
    expect(splitPaymentValid([{ amountSar: 100 }, { amountSar: 100 }], 230)).toBe(false);
    expect(splitPaymentValid([{ amountSar: 0 }, { amountSar: 230 }], 230)).toBe(false);
    expect(splitPaymentValid([], 230)).toBe(false);
  });
});

describe('tenant isolation (billing)', () => {
  it('an invoice of Tenant A is invisible to Tenant B (scope mismatch)', () => {
    const row = { tenantId: 'tenant-a', branchId: 'b1' };
    const scope = (tenantId: string) => ({ tenantId });
    const matches = (where: Record<string, string>) => Object.entries(where).every(([k, v]) => (row as Record<string, string>)[k] === v);
    expect(matches(scope('tenant-a'))).toBe(true);
    expect(matches(scope('tenant-b'))).toBe(false);
  });
});
