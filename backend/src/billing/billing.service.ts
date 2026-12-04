import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { tenantScope } from '../booking/booking.service';
import { gatewayFor } from './gateway.interface';

// Pure helpers — unit-tested without a DB (see billing.service.spec.ts).
export const VAT_RATE = 0.15; // Saudi VAT, 15%.
export function calcVat(subtotalSar: number, rate = VAT_RATE): { vatSar: number; totalSar: number } {
  const vatSar = Math.round(subtotalSar * rate);
  return { vatSar, totalSar: subtotalSar + vatSar };
}
/** Per-branch invoice number: INV-<branch code>-<seq>. Sequence is counted
 *  per branch so branch A and branch B never share a number series. */
export function invoiceNumber(branchCode: string, seq: number): string {
  return `INV-${branchCode.toUpperCase().replace(/[^A-Z0-9]/g, '')}-${String(seq).padStart(4, '0')}`;
}
export type InvoiceStatusLike = 'DRAFT' | 'ISSUED' | 'PAID' | 'PARTIALLY_PAID' | 'OVERDUE' | 'REFUNDED';
export function deriveInvoiceStatus(totalSar: number, paidSar: number, refundedSar: number): InvoiceStatusLike {
  const netPaid = paidSar - refundedSar;
  if (refundedSar > 0 && netPaid <= 0) return 'REFUNDED';
  if (netPaid >= totalSar) return 'PAID';
  if (netPaid > 0) return 'PARTIALLY_PAID';
  return 'ISSUED';
}
/** Split payment (e.g. cash + mada): parts must sum exactly to the amount due. */
export function splitPaymentValid(parts: { amountSar: number }[], amountDueSar: number): boolean {
  return parts.reduce((s, p) => s + p.amountSar, 0) === amountDueSar && parts.every((p) => p.amountSar > 0);
}

// Billing: invoices per branch (immutable branch_id), payments, refunds,
// payment links (stub gateway), ZATCA-ready fields, revenue by source.
@Injectable()
export class BillingService {
  constructor(private prisma: PrismaService) {}

  private async mustOwnInvoice(tenantId: string, id: string) {
    const inv = await this.prisma.invoice.findFirst({ where: { id, tenantId }, include: { payments: true, refunds: true } });
    if (!inv) throw new NotFoundException('invoice not found in this tenant');
    return inv;
  }

  async createInvoice(tenantId: string, input: {
    branchId: string; patientId: string; appointmentId?: string; sellerName: string;
    sellerVatNumber?: string; buyerName?: string; notes?: string;
    lines: { description: string; quantity?: number; unitPriceSar: number }[];
  }) {
    const patient = await this.prisma.patient.findFirst({ where: { id: input.patientId, tenantId } });
    if (!patient) throw new NotFoundException('patient not found in this tenant');
    if (patient.branchId !== input.branchId) throw new BadRequestException('patient belongs to another branch');
    const subtotalSar = input.lines.reduce((s, l) => s + (l.quantity ?? 1) * l.unitPriceSar, 0);
    const { vatSar, totalSar } = calcVat(subtotalSar);
    const branch = await this.prisma.branch.findFirst({ where: { id: input.branchId, tenantId } });
    if (!branch) throw new NotFoundException('branch not found in this tenant');
    const seq = (await this.prisma.invoice.count({ where: { tenantId, branchId: input.branchId } })) + 1;
    const number = invoiceNumber(branch.city.slice(0, 3), seq);
    return this.prisma.invoice.create({
      data: {
        tenantId, branchId: input.branchId, appointmentId: input.appointmentId, patientId: input.patientId,
        number, subtotalSar, vatSar, totalSar, status: 'ISSUED', sellerName: input.sellerName,
        sellerVatNumber: input.sellerVatNumber, buyerName: input.buyerName ?? patient.name,
        notes: input.notes, issuedAt: new Date(), zatcaQr: 'PENDING_ZATCA_CLEARANCE',
        lines: { create: input.lines.map((l) => ({ tenantId, description: l.description, quantity: l.quantity ?? 1, unitPriceSar: l.unitPriceSar, amountSar: (l.quantity ?? 1) * l.unitPriceSar })) },
      },
      include: { lines: true },
    });
  }

  listInvoices(tenantId: string, branchId?: string, status?: string) {
    return this.prisma.invoice.findMany({
      where: { ...tenantScope(tenantId, branchId), ...(status ? { status: status as never } : {}) },
      include: { lines: true, payments: true, refunds: true, patient: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  getInvoice(tenantId: string, id: string) {
    return this.mustOwnInvoice(tenantId, id);
  }

  /** Record one or more payments for an invoice (split cash+mada allowed).
   *  Each part is its own Payment row with its own method — never merged. */
  async recordPayments(tenantId: string, invoiceId: string, parts: { method: string; amountSar: number; paidBy?: string }[], actor: string) {
    const inv = await this.mustOwnInvoice(tenantId, invoiceId);
    if (inv.status === 'DRAFT') throw new ConflictException('draft invoice cannot take payments');
    const paidSoFar = inv.payments.reduce((s: number, p: { amountSar: number }) => s + p.amountSar, 0);
    const refundedSoFar = inv.refunds.reduce((s: number, r: { amountSar: number }) => s + r.amountSar, 0);
    const remaining = inv.totalSar - (paidSoFar - refundedSoFar);
    if (!splitPaymentValid(parts, remaining)) throw new BadRequestException(`payments must sum exactly to the remaining ${remaining} SAR`);
    const created = [];
    for (const part of parts) {
      created.push(await this.prisma.payment.create({
        data: { tenantId, branchId: inv.branchId, invoiceId, method: part.method as never, provider: 'STUB', amountSar: part.amountSar, paidBy: paidByOrActor(part.paidBy, actor) },
      }));
    }
    const newPaid = paidSoFar + parts.reduce((s, p) => s + p.amountSar, 0);
    const status = deriveInvoiceStatus(inv.totalSar, newPaid, refundedSoFar);
    const updated = await this.prisma.invoice.update({ where: { id: invoiceId }, data: { status: status as never, ...(status === 'PAID' ? { paidAt: new Date() } : {}) } });
    return { invoice: updated, payments: created };
  }

  /** Payment link for WhatsApp / chatbot: one link per invoice. Stub gateway
   *  until Moyasar/Tap are wired. The token is random; the link itself is
   *  what the patient opens — no gateway keys involved. */
  async paymentLink(tenantId: string, invoiceId: string) {
    const inv = await this.mustOwnInvoice(tenantId, invoiceId);
    const token = inv.paymentLinkToken ?? randomBytes(12).toString('hex');
    if (!inv.paymentLinkToken) await this.prisma.invoice.update({ where: { id: invoiceId }, data: { paymentLinkToken: token } });
    const gateway = gatewayFor(process.env.PAYMENT_PROVIDER ?? 'STUB');
    return gateway.createPaymentLink(invoiceId, inv.totalSar, token);
  }

  async refundPayment(tenantId: string, paymentId: string, amountSar: number, reason: string, actor: string) {
    const payment = await this.prisma.payment.findFirst({ where: { id: paymentId, tenantId }, include: { refunds: true, invoice: true } });
    if (!payment) throw new NotFoundException('payment not found in this tenant');
    const alreadyRefunded = payment.refunds.reduce((s: number, r: { amountSar: number }) => s + r.amountSar, 0);
    if (amountSar <= 0 || amountSar > payment.amountSar - alreadyRefunded) throw new BadRequestException('refund amount exceeds refundable balance');
    const refund = await this.prisma.refund.create({
      data: { tenantId, branchId: payment.branchId, paymentId, invoiceId: payment.invoiceId, amountSar, reason, actor },
    });
    const inv = await this.mustOwnInvoice(tenantId, payment.invoiceId);
    const paid = inv.payments.reduce((s: number, p: { amountSar: number }) => s + p.amountSar, 0);
    const refunded = inv.refunds.reduce((s: number, r: { amountSar: number }) => s + r.amountSar, 0) + amountSar;
    const status = deriveInvoiceStatus(inv.totalSar, paid, refunded);
    await this.prisma.invoice.update({ where: { id: payment.invoiceId }, data: { status: status as never } });
    return refund;
  }

  /** Revenue by source channel (first-touch = appointment.sourceChannel).
   *  Last-touch (campaign) revenue is in CampaignsService.funnel(). */
  async revenueBySource(tenantId: string, branchId?: string) {
    const invoices = await this.prisma.invoice.findMany({
      where: { ...tenantScope(tenantId, branchId), status: { in: ['PAID', 'PARTIALLY_PAID'] as never } },
      include: { appointment: true, payments: true },
    });
    const bySource = new Map<string, { bookings: number; revenueSar: number }>();
    for (const inv of invoices) {
      const source = inv.appointment?.sourceChannel ?? 'WEBSITE';
      const row = bySource.get(source) ?? { bookings: 0, revenueSar: 0 };
      row.bookings += 1;
      row.revenueSar += inv.payments.reduce((s: number, p: { amountSar: number }) => s + p.amountSar, 0);
      bySource.set(source, row);
    }
    return [...bySource.entries()].map(([sourceChannel, v]) => ({ sourceChannel, ...v }));
  }
}

function paidByOrActor(paidBy: string | undefined, actor: string): string {
  return paidBy ?? actor;
}
