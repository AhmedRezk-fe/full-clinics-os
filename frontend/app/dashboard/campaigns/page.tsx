'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { api } from '@/lib/api';
import { campaignFormSchema, type CampaignForm } from '@/lib/schemas';
import { t } from '@/lib/i18n';

// Campaigns: list + builder (template → audience preview → schedule → send)
// + detail funnel (sent → delivered → read → replied → booked → revenue).
export default function CampaignsPage() {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { data: campaigns = [], isLoading } = useQuery({ queryKey: ['campaigns'], queryFn: () => api.campaigns() });
  const { data: templates = [] } = useQuery({ queryKey: ['templates'], queryFn: api.templates });
  const { data: estimate } = useQuery({
    queryKey: ['campaign-estimate', selectedId], queryFn: () => api.campaignEstimate(selectedId!),
    enabled: !!selectedId,
  });
  const { data: funnel } = useQuery({
    queryKey: ['campaign-funnel', selectedId], queryFn: () => api.campaignFunnel(selectedId!),
    enabled: !!selectedId,
  });
  const form = useForm<CampaignForm>({ resolver: zodResolver(campaignFormSchema) });
  const create = useMutation({
    mutationFn: (v: CampaignForm) => api.createCampaign(v),
    onSuccess: (c) => { qc.invalidateQueries({ queryKey: ['campaigns'] }); setSelectedId(c.id); form.reset(); },
  });
  const send = useMutation({
    mutationFn: (id: string) => api.sendCampaign(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['campaigns'] }); qc.invalidateQueries({ queryKey: ['campaign-funnel', selectedId] }); },
  });

  return (
    <main>
      <h1>{t('campaigns.title')}</h1>
      <p>{t('campaigns.consent_note')}</p>
      {isLoading ? <p>{t('common.loading')}</p> : campaigns.length === 0 ? <p>{t('campaigns.empty')}</p> : (
        <ul>{campaigns.map((c) => (
          <li key={c.id}><button onClick={() => setSelectedId(c.id)}>
            {c.name} — {c.template.name} — {c.status}
          </button></li>))}</ul>
      )}
      {selectedId && estimate && (
        <section>
          <h2>{t('campaigns.audience')}</h2>
          <p>{estimate.audienceCount} — {t('campaigns.estimate')}: {estimate.estimatedCostSar} {estimate.currency} ({estimate.perMessageSar} {t('common.currency_sar')}{t('campaigns.per_message')})</p>
          <button onClick={() => send.mutate(selectedId)}>{t('campaigns.send')}</button>
        </section>
      )}
      {selectedId && funnel && (
        <section>
          <h2>{t('campaigns.funnel')}</h2>
          <p>{t('campaigns.sent')}: {funnel.sent} — {t('campaigns.delivered')}: {funnel.delivered} — {t('campaigns.read')}: {funnel.read} — {t('campaigns.replied')}: {funnel.replied} — {t('campaigns.booked')}: {funnel.booked}</p>
          <p>{t('campaigns.cost')}: {funnel.costSar} {t('common.currency_sar')} — {t('campaigns.revenue')}: {funnel.revenueSar} {t('common.currency_sar')} — {funnel.costPerBookingSar !== null ? `${funnel.costPerBookingSar} ${t('common.currency_sar')}${t('campaigns.per_booking')}` : '—'}</p>
        </section>
      )}
      <section>
        <h2>{t('campaigns.new')}</h2>
        <form onSubmit={form.handleSubmit((v) => create.mutate(v))}>
          <input {...form.register('branchId')} placeholder={t('booking.branch_id')} />
          <select {...form.register('templateId')}>
            <option value="">{t('campaigns.template')}</option>
            {templates.map((tpl) => <option key={tpl.id} value={tpl.id}>{tpl.name} {tpl.metaApproved ? '✓' : ''}</option>)}
          </select>
          <input {...form.register('name')} placeholder="حملة متابعة 6 شهور" />
          <input {...form.register('segment.city')} placeholder="الرياض" />
          <input type="datetime-local" {...form.register('scheduledAt')} />
          <button type="submit">{t('campaigns.new')}</button>
        </form>
      </section>
    </main>
  );
}
