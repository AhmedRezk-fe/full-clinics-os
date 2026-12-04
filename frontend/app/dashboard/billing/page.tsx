'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { api, type Invoice } from '@/lib/api';
import { invoiceFormSchema, payInvoiceSchema, refundSchema, type InvoiceForm } from '@/lib/schemas';
import { t } from '@/lib/i18n';

// Billing: invoices list + detail (lines, VAT 15%, payments, refunds) +
// split payment (cash + mada recorded separately) + payment-link copy.
const METHODS = ['CASH', 'MADA', 'VISA', 'MASTERCARD', 'APPLE_PAY', 'STC_PAY'] as const;

export default function BillingPage() {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const { data: invoices = [], isLoading } = useQuery({ queryKey: ['invoices'], queryFn: () => api.invoices() });
  const { data: revenue = [] } = useQuery({ queryKey: ['revenue-by-source'], queryFn: () => api.revenueBySource() });
  const selected: Invoice | undefined = invoices.find((i) => i.id === selectedId);
  const paid = (inv: Invoice) => inv.payments.reduce((s, p) => s + p.amountSar, 0);
  const remaining = (inv: Invoice) => inv.totalSar - paid(inv);

  const create = useMutation({
    mutationFn: (v: InvoiceForm) => api.createInvoice(v),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['invoices'] }); form.reset(); },
  });
  const form = useForm<InvoiceForm>({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: { lines: [{ description: '', quantity: 1, unitPriceSar: 0 }] },
  });
  const payForm = useForm({ resolver: zodResolver(payInvoiceSchema), defaultValues: { payments: [{ method: 'CASH' as const, amountSar: 0 }] } });
  const pay = useMutation({
    mutationFn: ({ id, payments }: { id: string; payments: { method: string; amountSar: number }[] }) => api.payInvoice(id, payments),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['invoices'] }),
  });
  const linkMut = useMutation({
    mutationFn: (id: string) => api.paymentLink(id),
    onSuccess: (r) => setLink(r.url),
  });
  const refundForm = useForm<z.infer<typeof refundSchema>>({ resolver: zodResolver(refundSchema) });
  const refund = useMutation({
    mutationFn: ({ paymentId, amountSar, reason }: { paymentId: string; amountSar: number; reason: string }) => api.refundPayment(paymentId, { amountSar, reason }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['invoices'] }),
  });

  return (
    <main>
      <h1>{t('billing.title')}</h1>
      <p>{t('billing.revenue_by_source')}: {revenue.map((r) => `${r.sourceChannel} — ${r.revenueSar} ${t('common.currency_sar')} (${r.bookings})`).join(' | ') || '—'}</p>
      {isLoading ? <p>{t('common.loading')}</p> : invoices.length === 0 ? <p>{t('billing.empty')}</p> : (
        <ul>{invoices.map((inv) => (
          <li key={inv.id}><button onClick={() => setSelectedId(inv.id)}>
            {inv.number} — {inv.patient.name} — {inv.totalSar} {t('common.currency_sar')} — {inv.status} — {t('billing.paid')}: {paid(inv)} {t('common.currency_sar')}
          </button></li>))}</ul>
      )}
      {selected && (
        <section>
          <h2>{selected.number}</h2>
          <p>{t('billing.subtotal')}: {selected.subtotalSar} {t('common.currency_sar')} — {t('billing.vat')}: {selected.vatSar} {t('common.currency_sar')} — {t('billing.total')}: {selected.totalSar} {t('common.currency_sar')}</p>
          <p>{t('billing.paid')}: {paid(selected)} {t('common.currency_sar')} — {t('billing.remaining')}: {remaining(selected)} {t('common.currency_sar')} — ZATCA: {selected.zatcaQr ?? '—'}</p>
          <ul>{selected.lines.map((l, i) => <li key={i}>{l.description} × {l.quantity} — {l.amountSar} {t('common.currency_sar')}</li>)}</ul>
          <ul>{selected.payments.map((p) => (
            <li key={p.id}>{p.method} — {p.amountSar} {t('common.currency_sar')} ({p.provider})
              <form onSubmit={refundForm.handleSubmit((v) => refund.mutate({ paymentId: p.id, ...v }))}>
                <input type="number" {...refundForm.register('amountSar', { valueAsNumber: true })} placeholder="0" />
                <input {...refundForm.register('reason')} placeholder={t('billing.refund_reason')} />
                <button type="submit">{t('billing.refund')}</button>
              </form>
            </li>))}</ul>
          <p>{t('billing.split_hint')}</p>
          <form onSubmit={payForm.handleSubmit((v) => pay.mutate({ id: selected.id, payments: v.payments }))}>
            <select {...payForm.register('payments.0.method')}>{METHODS.map((m) => <option key={m} value={m}>{m}</option>)}</select>
            <input type="number" {...payForm.register('payments.0.amountSar', { valueAsNumber: true })} placeholder="0" />
            <button type="submit">{t('billing.pay')}</button>
          </form>
          <button onClick={() => linkMut.mutate(selected.id)}>{t('billing.pay_link')}</button>
          {link && <p>{t('billing.copy_link')}: {link}</p>}
        </section>
      )}
      <section>
        <h2>{t('billing.new')}</h2>
        <form onSubmit={form.handleSubmit((v) => create.mutate(v))}>
          <input {...form.register('branchId')} placeholder={t('booking.branch_id')} />
          <input {...form.register('patientId')} placeholder={t('booking.patient_id')} />
          <input {...form.register('sellerName')} placeholder="عيادة النور" />
          <input {...form.register('lines.0.description')} placeholder="كشف عام" />
          <input type="number" {...form.register('lines.0.unitPriceSar', { valueAsNumber: true })} placeholder="200" />
          <button type="submit">{t('billing.new')}</button>
        </form>
      </section>
    </main>
  );
}
