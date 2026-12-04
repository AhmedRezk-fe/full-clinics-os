// Billing: invoices table + detail (lines, VAT 15%, payments, refunds) +
// split payment (cash + mada recorded separately) + payment-link copy.
// Polish slice: table instead of bullet list, status as Arabic pills,
// payment methods as Arabic labels, revenue-by-source as cards, dropdowns
// instead of raw ids, loading skeletons + empty states.
'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { api, type Invoice } from '@/lib/api';
import { invoiceFormSchema, payInvoiceSchema, refundSchema, type InvoiceForm } from '@/lib/schemas';
import { statusLabel, statusPillClass } from '@/lib/status';
import { t } from '@/lib/i18n';

const METHODS = ['CASH', 'MADA', 'VISA', 'MASTERCARD', 'APPLE_PAY', 'STC_PAY'] as const;
const METHOD_LABELS: Record<string, string> = {
  CASH: 'billing.m_cash', MADA: 'billing.m_mada', VISA: 'billing.m_visa',
  MASTERCARD: 'billing.m_mastercard', APPLE_PAY: 'billing.m_apple_pay', STC_PAY: 'billing.m_stc_pay',
};

export default function BillingPage() {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const { data: invoices = [], isLoading, isError } = useQuery({ queryKey: ['invoices'], queryFn: () => api.invoices() });
  const { data: revenue = [] } = useQuery({ queryKey: ['revenue-by-source'], queryFn: () => api.revenueBySource() });
  const { data: directory } = useQuery({ queryKey: ['directory'], queryFn: api.directory });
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
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">{t('billing.title')}</h1>

      <section>
        <h2 className="mb-2 text-sm font-bold text-muted-foreground">{t('billing.revenue_by_source')}</h2>
        {revenue.length === 0 ? (
          <p className="text-sm text-muted-foreground">—</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {revenue.map((r) => (
              <div key={r.sourceChannel} className="stat-card">
                <p className="text-sm text-muted-foreground">{r.sourceChannel}</p>
                <p className="text-xl font-bold" dir="ltr">{r.revenueSar} {t('common.currency_sar')}</p>
                <p className="text-xs text-muted-foreground" dir="ltr">{r.bookings} {t('billing.bookings')}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {isLoading ? (
        <div className="flex flex-col gap-2"><div className="skeleton h-12 w-full" /><div className="skeleton h-12 w-full" /></div>
      ) : isError ? (
        <div className="empty-state">
          <p>{t('common.error')}</p>
          <button type="button" className="btn btn-primary" onClick={() => qc.invalidateQueries({ queryKey: ['invoices'] })}>{t('common.retry')}</button>
        </div>
      ) : invoices.length === 0 ? (
        <div className="empty-state"><p>{t('billing.empty')}</p></div>
      ) : (
        <section className="card overflow-x-auto">
          <table className="table">
            <thead>
              <tr><th>{t('billing.invoices')}</th><th>{t('emr.patient')}</th><th>{t('billing.total')}</th><th>{t('billing.paid')}</th><th>{t('billing.remaining')}</th><th>{t('emr.status')}</th></tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id} className={selectedId === inv.id ? 'bg-muted' : ''}>
                  <td><button type="button" className="font-bold text-primary hover:underline" onClick={() => setSelectedId(inv.id)}>{inv.number}</button></td>
                  <td>{inv.patient.name}</td>
                  <td dir="ltr">{inv.totalSar} {t('common.currency_sar')}</td>
                  <td dir="ltr">{paid(inv)} {t('common.currency_sar')}</td>
                  <td dir="ltr">{remaining(inv)} {t('common.currency_sar')}</td>
                  <td><span className={`badge ${statusPillClass(inv.status)}`}>{statusLabel(inv.status)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {selected && (
        <section className="card">
          <h2 className="font-bold">{selected.number}</h2>
          <p className="mt-1 text-sm">{t('billing.subtotal')}: <span dir="ltr">{selected.subtotalSar} {t('common.currency_sar')}</span> — {t('billing.vat')}: <span dir="ltr">{selected.vatSar} {t('common.currency_sar')}</span> — {t('billing.total')}: <span dir="ltr">{selected.totalSar} {t('common.currency_sar')}</span></p>
          <p className="text-sm">{t('billing.paid')}: <span dir="ltr">{paid(selected)} {t('common.currency_sar')}</span> — {t('billing.remaining')}: <span dir="ltr">{remaining(selected)} {t('common.currency_sar')}</span> — ZATCA: {selected.zatcaQr ?? '—'}</p>
          <table className="table mt-3">
            <thead><tr><th>{t('billing.line_description')}</th><th>{t('billing.total')}</th></tr></thead>
            <tbody>
              {selected.lines.map((l, i) => (
                <tr key={i}><td>{l.description} × <span dir="ltr">{l.quantity}</span></td><td dir="ltr">{l.amountSar} {t('common.currency_sar')}</td></tr>
              ))}
            </tbody>
          </table>
          <ul className="mt-3 flex flex-col gap-2">
            {selected.payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-2 text-sm">
                <span className="badge badge-info">{t(METHOD_LABELS[p.method] ?? 'billing.method')}</span>
                <span dir="ltr">{p.amountSar} {t('common.currency_sar')}</span>
                <span className="text-muted-foreground">({p.provider})</span>
                <form className="flex gap-1" onSubmit={refundForm.handleSubmit((v) => refund.mutate({ paymentId: p.id, ...v }))}>
                  <input className="input w-24" type="number" {...refundForm.register('amountSar', { valueAsNumber: true })} placeholder="0" />
                  <input className="input w-40" {...refundForm.register('reason')} placeholder={t('billing.refund_reason')} />
                  <button type="submit" className="btn btn-sm">{t('billing.refund')}</button>
                </form>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">{t('billing.split_hint')}</p>
          <form className="mt-2 flex flex-wrap gap-2" onSubmit={payForm.handleSubmit((v) => pay.mutate({ id: selected.id, payments: v.payments }))}>
            <select className="select w-auto" {...payForm.register('payments.0.method')}>
              {METHODS.map((m) => <option key={m} value={m}>{t(METHOD_LABELS[m])}</option>)}
            </select>
            <input className="input w-32" type="number" {...payForm.register('payments.0.amountSar', { valueAsNumber: true })} placeholder="0" />
            <button type="submit" className="btn btn-primary">{t('billing.pay')}</button>
          </form>
          <button type="button" className="btn mt-2" onClick={() => linkMut.mutate(selected.id)}>{t('billing.pay_link')}</button>
          {link && <p className="mt-2 text-sm">{t('billing.copy_link')}: <span dir="ltr" className="break-all">{link}</span></p>}
        </section>
      )}

      <section className="card">
        <h2 className="font-bold">{t('billing.new')}</h2>
        <form className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={form.handleSubmit((v) => create.mutate(v))}>
          <label className="text-sm">{t('finance.branch')}
            <select className="select mt-1" {...form.register('branchId')}>
              <option value="">{t('common.choose')}</option>
              {(directory?.branches ?? []).map((br) => <option key={br.id} value={br.id}>{br.name} — {br.city}</option>)}
            </select>
          </label>
          <label className="text-sm">{t('emr.patient')}
            <select className="select mt-1" {...form.register('patientId')}>
              <option value="">{t('common.choose')}</option>
              {(directory?.patients ?? []).map((p) => <option key={p.id} value={p.id}>{p.name} — {p.phone}</option>)}
            </select>
          </label>
          <label className="text-sm">{t('billing.seller')}
            <input className="input mt-1" {...form.register('sellerName')} placeholder="عيادة النور" />
          </label>
          <label className="text-sm">{t('billing.line_description')}
            <input className="input mt-1" {...form.register('lines.0.description')} placeholder="كشف عام" />
          </label>
          <label className="text-sm">{t('billing.total')}
            <input className="input mt-1" type="number" {...form.register('lines.0.unitPriceSar', { valueAsNumber: true })} placeholder="200" />
          </label>
          <div className="sm:col-span-2">
            <button type="submit" className="btn btn-primary">{t('billing.new')}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
