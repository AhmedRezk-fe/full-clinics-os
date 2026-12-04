// Campaigns: list (table) + builder (template → audience preview →
// schedule → send) + detail funnel (sent → delivered → read → replied →
// booked → revenue). Polish slice: table instead of bullet list, funnel as
// a stat row with bars, status as Arabic pills, branch as a dropdown.
'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { api } from '@/lib/api';
import { campaignFormSchema, type CampaignForm } from '@/lib/schemas';
import { statusLabel, statusPillClass } from '@/lib/status';
import { t } from '@/lib/i18n';

export default function CampaignsPage() {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { data: campaigns = [], isLoading, isError } = useQuery({ queryKey: ['campaigns'], queryFn: () => api.campaigns() });
  const { data: templates = [] } = useQuery({ queryKey: ['templates'], queryFn: api.templates });
  const { data: directory } = useQuery({ queryKey: ['directory'], queryFn: api.directory });
  const { data: estimate } = useQuery({
    queryKey: ['campaign-estimate', selectedId], queryFn: () => api.campaignEstimate(selectedId!),
    enabled: !!selectedId,
  });
  const { data: funnel } = useQuery({
    queryKey: ['campaign-funnel', selectedId], queryFn: () => api.campaignFunnel(selectedId!),
    enabled: !!selectedId,
  });
  const form = useForm<CampaignForm>({ resolver: zodResolver(campaignFormSchema), defaultValues: { branchId: '', templateId: '', name: '' } });
  const create = useMutation({
    mutationFn: (v: CampaignForm) => api.createCampaign(v),
    onSuccess: (c) => { qc.invalidateQueries({ queryKey: ['campaigns'] }); setSelectedId(c.id); form.reset({ branchId: '', templateId: '', name: '' }); },
  });
  const send = useMutation({
    mutationFn: (id: string) => api.sendCampaign(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['campaigns'] }); qc.invalidateQueries({ queryKey: ['campaign-funnel', selectedId] }); },
  });

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">{t('campaigns.title')}</h1>
      <p className="text-sm text-muted-foreground">{t('campaigns.consent_note')}</p>

      {isLoading ? (
        <div className="flex flex-col gap-2"><div className="skeleton h-12 w-full" /><div className="skeleton h-12 w-full" /></div>
      ) : isError ? (
        <div className="empty-state">
          <p>{t('common.error')}</p>
          <button type="button" className="btn btn-primary" onClick={() => qc.invalidateQueries({ queryKey: ['campaigns'] })}>{t('common.retry')}</button>
        </div>
      ) : campaigns.length === 0 ? (
        <div className="empty-state"><p>{t('campaigns.empty')}</p></div>
      ) : (
        <section className="card overflow-x-auto">
          <table className="table">
            <thead>
              <tr><th>{t('campaigns.new')}</th><th>{t('campaigns.template')}</th><th>{t('emr.status')}</th></tr>
            </thead>
            <tbody>
              {campaigns.map((c) => (
                <tr key={c.id} className={selectedId === c.id ? 'bg-muted' : ''}>
                  <td><button type="button" className="font-bold text-primary hover:underline" onClick={() => setSelectedId(c.id)}>{c.name}</button></td>
                  <td>{c.template.name}</td>
                  <td><span className={`badge ${statusPillClass(c.status)}`}>{statusLabel(c.status)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {selectedId && estimate && (
        <section className="card">
          <h2 className="font-bold">{t('campaigns.audience')}</h2>
          <p className="mt-1 text-sm"><span dir="ltr">{estimate.audienceCount}</span> — {t('campaigns.estimate')}: <span dir="ltr">{estimate.estimatedCostSar} {estimate.currency}</span> (<span dir="ltr">{estimate.perMessageSar} {t('common.currency_sar')}{t('campaigns.per_message')}</span>)</p>
          <button type="button" className="btn btn-primary mt-2" onClick={() => send.mutate(selectedId)}>{t('campaigns.send')}</button>
        </section>
      )}
      {selectedId && funnel && (
        <section className="card">
          <h2 className="font-bold">{t('campaigns.funnel')}</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {([
              ['campaigns.sent', funnel.sent],
              ['campaigns.delivered', funnel.delivered],
              ['campaigns.read', funnel.read],
              ['campaigns.replied', funnel.replied],
              ['campaigns.booked', funnel.booked],
            ] as const).map(([key, value]) => (
              <div key={key} className="stat-card">
                <p className="text-sm text-muted-foreground">{t(key)}</p>
                <p className="text-2xl font-bold" dir="ltr">{value}</p>
                <div className="h-1.5 w-full overflow-hidden rounded bg-muted">
                  <div className="h-full bg-primary" style={{ width: `${funnel.sent > 0 ? Math.round((value / funnel.sent) * 100) : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm">{t('campaigns.cost')}: <span dir="ltr">{funnel.costSar} {t('common.currency_sar')}</span> — {t('campaigns.revenue')}: <span dir="ltr">{funnel.revenueSar} {t('common.currency_sar')}</span> — {funnel.costPerBookingSar !== null ? <span dir="ltr">{funnel.costPerBookingSar} {t('common.currency_sar')}{t('campaigns.per_booking')}</span> : '—'}</p>
        </section>
      )}

      <section className="card">
        <h2 className="font-bold">{t('campaigns.new')}</h2>
        <form className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={form.handleSubmit((v) => create.mutate(v))}>
          <label className="text-sm">{t('finance.branch')}
            <select className="select mt-1" {...form.register('branchId')}>
              <option value="">{t('common.choose')}</option>
              {(directory?.branches ?? []).map((br) => <option key={br.id} value={br.id}>{br.name} — {br.city}</option>)}
            </select>
          </label>
          <label className="text-sm">{t('campaigns.template')}
            <select className="select mt-1" {...form.register('templateId')}>
              <option value="">{t('campaigns.template')}</option>
              {templates.map((tpl) => <option key={tpl.id} value={tpl.id}>{tpl.name} {tpl.metaApproved ? '✓' : ''}</option>)}
            </select>
          </label>
          <label className="text-sm">{t('campaigns.new')}
            <input className="input mt-1" {...form.register('name')} placeholder="حملة متابعة 6 شهور" />
          </label>
          <label className="text-sm">{t('emr.city')}
            <input className="input mt-1" {...form.register('segment.city')} placeholder="الرياض" />
          </label>
          <label className="text-sm">{t('campaigns.schedule')}
            <input className="input mt-1" type="datetime-local" {...form.register('scheduledAt')} />
          </label>
          <div className="sm:col-span-2">
            <button type="submit" className="btn btn-primary">{t('campaigns.new')}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
