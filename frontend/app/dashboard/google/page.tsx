'use client';
// Dashboard Google (Business Profile + Reserve readiness) page —
// composes google feature components only. Polished: branch dropdown
// (never a raw id), connection cards with badges, sync table with
// per-field badges, reviews with rating badges, readiness checklist;
// loading + error + empty states. No live Google API call is made;
// connect is PENDING_CONFIG until the clinic's Google Cloud project
// is wired, and Reserve readiness never claims live booking.
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { t } from '@/lib/i18n';
import { BranchSelect } from '@/components/BranchSelect';
import {
  GoogleConnectionCard, GoogleSyncRuns, GoogleReviews, ReserveReadinessList,
  useConnectStatus, useGoogleConnections, useRegisterConnection,
  useGoogleSyncRuns, useRunSync, useGoogleReviews, useDraftReply, useReserveReadiness,
} from '@/features/google';

export default function GooglePage() {
  const [branchId, setBranchId] = useState('');
  const [profileName, setProfileName] = useState('');
  const [profileAddress, setProfileAddress] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [replyText, setReplyText] = useState('');
  const { data: branches = [] } = useQuery({ queryKey: ['branches'], queryFn: () => api.branches() });
  const { data: connect, isLoading, isError, refetch } = useConnectStatus(branchId || undefined);
  const { data: connections = [] } = useGoogleConnections();
  const { data: runs = [] } = useGoogleSyncRuns(branchId || undefined);
  const { data: reviews = [] } = useGoogleReviews(branchId || undefined);
  const { data: readiness } = useReserveReadiness(branchId || undefined);
  const register = useRegisterConnection();
  const runSync = useRunSync();
  const draftReply = useDraftReply();

  if (branchId && isLoading) return <p className="p-4">{t('common.loading')}</p>;
  if (branchId && isError) {
    return (
      <main className="flex flex-col gap-4 p-4">
        <h1 className="text-xl font-bold">{t('google.title')}</h1>
        <div className="rounded border border-destructive bg-destructive/10 p-4">
          <p className="text-sm text-destructive">{t('common.error_loading')}</p>
          <button type="button" className="mt-2 rounded bg-primary px-3 py-1 text-sm text-primary-foreground" onClick={() => refetch()}>{t('common.retry')}</button>
        </div>
      </main>
    );
  }
  return (
    <main className="flex flex-col gap-4 p-4">
      <h1 className="text-xl font-bold">{t('google.title')}</h1>
      <BranchSelect branches={branches} value={branchId} onChange={setBranchId} label={t('google.branch')} allLabel={t('common.all_branches')} />
      {connect && (
        <section className="rounded border border-border p-4">
          <h2 className="font-bold">{t('google.connect')}</h2>
          <p className="mt-1 text-sm">
            <span className="inline-block rounded-full bg-muted px-2 py-0.5 text-muted-foreground">{connect.status}</span>
          </p>
          <p className="mt-2 text-sm text-muted-foreground">{connect.note}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t('google.pending_config')}</p>
        </section>
      )}
      <section className="rounded border border-border p-4">
        <h2 className="font-bold">{t('google.connections')}</h2>
        {connections.length === 0 && <p className="mt-2 text-sm text-muted-foreground">{t('google.empty')}</p>}
        <div className="mt-2 flex flex-col gap-2">
          {connections.map((c) => <GoogleConnectionCard key={c.id} connection={c} />)}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input className="rounded border border-border bg-background p-2 text-sm" value={profileName} onChange={(e) => setProfileName(e.target.value)} placeholder={t('google.profile_name')} aria-label={t('google.profile_name')} />
          <input className="rounded border border-border bg-background p-2 text-sm" value={profileAddress} onChange={(e) => setProfileAddress(e.target.value)} placeholder={t('google.address')} aria-label={t('google.address')} />
          <input className="rounded border border-border bg-background p-2 text-sm" value={profilePhone} onChange={(e) => setProfilePhone(e.target.value)} placeholder={t('google.phone')} aria-label={t('google.phone')} />
          <button
            type="button"
            className="rounded bg-primary px-3 py-2 text-sm text-primary-foreground"
            disabled={!branchId || !profileName}
            onClick={() => register.mutate({ branchId, profileName, address: profileAddress || undefined, phone: profilePhone || undefined })}
          >{t('google.register')}</button>
        </div>
      </section>
      <GoogleSyncRuns runs={runs} onRunSync={() => branchId && runSync.mutate({ branchId })} />
      <section className="rounded border border-border p-4">
        <label className="text-sm">{t('google.reply_draft')}
          <input className="ml-2 rounded border border-border bg-background p-2" value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder={t('google.reply_draft')} />
        </label>
        <div className="mt-3">
          <GoogleReviews reviews={reviews} onDraftReply={(id) => replyText && draftReply.mutate({ id, reply: replyText })} />
        </div>
      </section>
      {readiness && <ReserveReadinessList readiness={readiness} />}
    </main>
  );
}
