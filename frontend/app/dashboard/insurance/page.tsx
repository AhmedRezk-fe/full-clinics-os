'use client';
// Dashboard Insurance (nphies) page — composes insurance feature
// components only. Polished: branch dropdown (never a raw id), claims
// status filter, cards, table with badges, eligibility panel; loading +
// error + empty states on every section. Live nphies is NOT wired (see
// feature docs) — the manual confirm / queued submit paths are the
// working ones.
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { t } from '@/lib/i18n';
import { BranchSelect } from '@/components/BranchSelect';
import {
  InsuranceDashboardCards, ClaimsList, EligibilityPanel,
  useInsuranceDashboard, useClaims, useEligibility,
  useReadyClaim, useSubmitClaim, useConfirmEligibility,
} from '@/features/insurance';

const CLAIM_STATUSES = ['', 'DRAFT', 'READY', 'SUBMITTED', 'ACKNOWLEDGED', 'APPROVED', 'PARTIALLY_APPROVED', 'REJECTED', 'PAID', 'APPEALED'] as const;

export default function InsurancePage() {
  const [branchId, setBranchId] = useState('');
  const [status, setStatus] = useState('');
  const { data: branches = [] } = useQuery({ queryKey: ['branches'], queryFn: () => api.branches() });
  const { data: dashboard, isLoading, isError, refetch } = useInsuranceDashboard(branchId || undefined);
  const { data: claims = [], isLoading: claimsLoading, isError: claimsError } = useClaims(branchId || undefined, status || undefined);
  const { data: checks = [] } = useEligibility(undefined, branchId || undefined);
  const readyClaim = useReadyClaim();
  const submitClaim = useSubmitClaim();
  const confirmEligibility = useConfirmEligibility();

  if (isLoading) return <p className="p-4">{t('common.loading')}</p>;
  if (isError) {
    return (
      <main className="flex flex-col gap-4 p-4">
        <h1 className="text-xl font-bold">{t('insurance.title')}</h1>
        <div className="rounded border border-destructive bg-destructive/10 p-4">
          <p className="text-sm text-destructive">{t('common.error_loading')}</p>
          <button type="button" className="mt-2 rounded bg-primary px-3 py-1 text-sm text-primary-foreground" onClick={() => refetch()}>{t('common.retry')}</button>
        </div>
      </main>
    );
  }
  return (
    <main className="flex flex-col gap-4 p-4">
      <h1 className="text-xl font-bold">{t('insurance.title')}</h1>
      <div className="flex flex-wrap items-center gap-4">
        <BranchSelect branches={branches} value={branchId} onChange={setBranchId} label={t('insurance.branch')} allLabel={t('common.all_branches')} />
        <label className="text-sm">{t('insurance.filter_status')}
          <select className="ml-2 rounded border border-border bg-background p-2" value={status} onChange={(e) => setStatus(e.target.value)}>
            {CLAIM_STATUSES.map((s) => (
              <option key={s || 'all'} value={s}>{s === '' ? t('insurance.all_statuses') : t(`insurance.claim_${s.toLowerCase()}`)}</option>
            ))}
          </select>
        </label>
      </div>
      {dashboard && <InsuranceDashboardCards dashboard={dashboard} />}
      <section className="rounded border border-border p-4">
        <h2 className="font-bold">{t('insurance.claims')}</h2>
        {claimsLoading ? <p className="mt-2 text-sm">{t('common.loading')}</p>
          : claimsError ? <p className="mt-2 text-sm text-destructive">{t('common.error_loading')}</p>
          : (
            <div className="mt-2">
              <ClaimsList
                claims={claims}
                onReady={(id) => readyClaim.mutate(id)}
                onSubmit={(id) => submitClaim.mutate(id)}
              />
            </div>
          )}
      </section>
      <EligibilityPanel
        checks={checks}
        onConfirm={(id) => confirmEligibility.mutate({ id, body: { status: 'MANUAL', notes: 'confirmed manually with the insurer' } })}
      />
    </main>
  );
}
