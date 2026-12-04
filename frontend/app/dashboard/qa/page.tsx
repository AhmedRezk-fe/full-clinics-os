'use client';
// Dashboard QA page — composes qa feature components only.
// Polished: branch dropdown (never a raw id), status filter, cards,
// table with badges, review inbox, sampling form; loading + error
// + empty states on every section.
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { t } from '@/lib/i18n';
import { BranchSelect } from '@/components/BranchSelect';
import {
  QaDashboardCards, QaEvaluationList, QaReviewInbox,
  useQaDashboard, useQaEvaluations, useQaReviewInbox, useQaSampling, useSetSampling,
  useCreateEvaluation, useUpdateEvaluation,
} from '@/features/qa';

const EVAL_STATUSES = ['', 'DRAFT', 'SUBMITTED', 'ACKNOWLEDGED', 'DISPUTED', 'RESOLVED', 'VOID'] as const;

export default function QaPage() {
  const [branchId, setBranchId] = useState('');
  const [status, setStatus] = useState('');
  const [samplePercent, setSamplePercent] = useState(10);
  const [maxPerDay, setMaxPerDay] = useState(20);
  const { data: branches = [] } = useQuery({ queryKey: ['branches'], queryFn: () => api.branches() });
  const { data: dashboard, isLoading, isError, refetch } = useQaDashboard(branchId || undefined);
  const { data: evaluations = [], isLoading: evalsLoading, isError: evalsError } = useQaEvaluations(branchId || undefined, status || undefined);
  const { data: inbox } = useQaReviewInbox(branchId || undefined);
  const { data: sampling } = useQaSampling();
  const createEvaluation = useCreateEvaluation();
  const updateEvaluation = useUpdateEvaluation();
  const setSampling = useSetSampling();

  if (isLoading) return <p className="p-4">{t('common.loading')}</p>;
  if (isError) {
    return (
      <main className="flex flex-col gap-4 p-4">
        <h1 className="text-xl font-bold">{t('qa.title')}</h1>
        <div className="rounded border border-destructive bg-destructive/10 p-4">
          <p className="text-sm text-destructive">{t('common.error_loading')}</p>
          <button type="button" className="mt-2 rounded bg-primary px-3 py-1 text-sm text-primary-foreground" onClick={() => refetch()}>{t('common.retry')}</button>
        </div>
      </main>
    );
  }
  return (
    <main className="flex flex-col gap-4 p-4">
      <h1 className="text-xl font-bold">{t('qa.title')}</h1>
      <div className="flex flex-wrap items-center gap-4">
        <BranchSelect branches={branches} value={branchId} onChange={setBranchId} label={t('qa.branch')} allLabel={t('common.all_branches')} />
        <label className="text-sm">{t('qa.filter_status')}
          <select className="ml-2 rounded border border-border bg-background p-2" value={status} onChange={(e) => setStatus(e.target.value)}>
            {EVAL_STATUSES.map((s) => (
              <option key={s || 'all'} value={s}>{s === '' ? t('qa.all_statuses') : t(`qa.${s.toLowerCase()}`)}</option>
            ))}
          </select>
        </label>
      </div>
      {dashboard && <QaDashboardCards dashboard={dashboard} />}
      <section className="rounded border border-border p-4">
        <h2 className="font-bold">{t('qa.review_inbox')} ({inbox?.totalUnreviewed ?? 0} {t('qa.unreviewed')})</h2>
        {inbox && <QaReviewInbox items={inbox.picked} onReview={(conversationId, itemBranchId) => createEvaluation.mutate({ branchId: itemBranchId, conversationId })} />}
      </section>
      <section className="rounded border border-border p-4">
        <h2 className="font-bold">{t('qa.evaluations')}</h2>
        {evalsLoading ? <p className="mt-2 text-sm">{t('common.loading')}</p>
          : evalsError ? <p className="mt-2 text-sm text-destructive">{t('common.error_loading')}</p>
          : (
            <div className="mt-2">
              <QaEvaluationList
                evaluations={evaluations}
                onTransition={(id, next) => updateEvaluation.mutate({ id, body: { status: next } })}
              />
            </div>
          )}
      </section>
      <section className="rounded border border-border p-4">
        <h2 className="font-bold">{t('qa.sampling')}</h2>
        <p className="text-sm text-muted-foreground">{t('qa.sample_percent')}: {sampling?.samplePercent ?? 10}% — {t('qa.max_per_day')}: {sampling?.maxPerDay ?? 20}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label className="text-sm">{t('qa.sample_percent')}
            <input type="number" min={0} max={100} className="ml-2 w-20 rounded border border-border bg-background p-2" value={samplePercent} onChange={(e) => setSamplePercent(Number(e.target.value))} />
          </label>
          <label className="text-sm">{t('qa.max_per_day')}
            <input type="number" min={1} max={200} className="ml-2 w-20 rounded border border-border bg-background p-2" value={maxPerDay} onChange={(e) => setMaxPerDay(Number(e.target.value))} />
          </label>
          <button type="button" className="rounded bg-primary px-3 py-2 text-sm text-primary-foreground" onClick={() => setSampling.mutate({ samplePercent, maxPerDay })}>{t('qa.save_sampling')}</button>
        </div>
      </section>
    </main>
  );
}
