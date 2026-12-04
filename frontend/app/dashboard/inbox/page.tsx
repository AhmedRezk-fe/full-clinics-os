// Inbox: 3 panels — conversations | chat | patient details.
// Polish slice: Tailwind grid (no inline styles), bubbles with avatar +
// name, AI mode as Arabic labels (never raw enum), proper empty states.
// Rich cards (doctor / calendar) render inside the chat thread.
'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { api } from '@/lib/api';
import { messageSchema } from '@/lib/schemas';
import { useInboxStore } from '@/lib/store';
import { t } from '@/lib/i18n';

const AI_MODES = ['AI_ACTIVE', 'AI_SUGGEST_ONLY', 'HUMAN_TAKEOVER', 'AI_PAUSED'] as const;
const AI_MODE_LABELS: Record<string, string> = {
  AI_ACTIVE: 'inbox.mode_ai_active',
  AI_SUGGEST_ONLY: 'inbox.mode_suggest',
  HUMAN_TAKEOVER: 'inbox.mode_human',
  AI_PAUSED: 'inbox.mode_paused',
};

export default function InboxPage() {
  const qc = useQueryClient();
  const { selectedConversationId, selectConversation } = useInboxStore();
  const { data: conversations = [], isLoading, isError } = useQuery({ queryKey: ['conversations'], queryFn: api.conversations });
  const { data: messages = [] } = useQuery({
    queryKey: ['messages', selectedConversationId],
    queryFn: () => api.messages(selectedConversationId!),
    enabled: !!selectedConversationId,
  });
  const send = useMutation({
    mutationFn: (v: { body: string }) => api.sendMessage(selectedConversationId!, { ...v, sender: 'STAFF' }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['messages', selectedConversationId] }); form.reset(); },
  });
  const form = useForm<{ body: string }>({ resolver: zodResolver(messageSchema) });
  const mode = useMutation({
    mutationFn: (aiMode: string) => api.setAiMode(selectedConversationId!, aiMode),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['conversations'] }),
  });
  const selected = conversations.find((c) => c.id === selectedConversationId);

  return (
    <div className="flex h-full flex-col gap-4">
      <h1 className="text-xl font-bold">{t('inbox.title')}</h1>
      {isLoading ? (
        <div className="grid flex-1 gap-4 lg:grid-cols-[280px_1fr_300px]">
          <div className="skeleton h-64 w-full" /><div className="skeleton h-64 w-full" /><div className="skeleton h-64 w-full" />
        </div>
      ) : isError ? (
        <div className="empty-state">
          <p>{t('common.error')}</p>
          <button type="button" className="btn btn-primary" onClick={() => qc.invalidateQueries({ queryKey: ['conversations'] })}>{t('common.retry')}</button>
        </div>
      ) : (
        <div className="grid flex-1 gap-4 lg:grid-cols-[280px_1fr_300px]">
          <section className="card flex flex-col gap-2 overflow-y-auto">
            {conversations.length === 0 ? (
              <div className="empty-state"><p>{t('inbox.empty')}</p></div>
            ) : (
              <ul className="flex flex-col gap-1">
                {conversations.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => selectConversation(c.id)}
                      className={`w-full rounded px-3 py-2 text-start text-sm ${c.id === selectedConversationId ? 'bg-primary font-bold text-primary-foreground' : 'hover:bg-muted'}`}
                    >
                      <span className="block font-medium">{c.patient?.name ?? c.channel}</span>
                      <span className="mt-1 flex gap-1">
                        <span className="badge badge-info">{c.channel}</span>
                        <span className="badge badge-muted">{t(AI_MODE_LABELS[c.aiMode] ?? 'inbox.ai_mode')}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="card flex flex-col gap-3 overflow-y-auto">
            {!selected ? (
              <div className="empty-state"><p>{t('inbox.select')}</p></div>
            ) : (
              <>
                <p className="text-sm">
                  {t('inbox.ai_mode')}:{' '}
                  <select className="select w-auto" value={selected.aiMode} onChange={(e) => mode.mutate(e.target.value)}>
                    {AI_MODES.map((m) => <option key={m} value={m}>{t(AI_MODE_LABELS[m])}</option>)}
                  </select>
                </p>
                <ul className="flex flex-1 flex-col gap-2">
                  {messages.map((m) => {
                    const mine = m.sender === 'STAFF' || m.sender === 'AI';
                    return (
                      <li key={m.id} className={`flex ${mine ? 'justify-start' : 'justify-end'}`}>
                        <div className={`max-w-[75%] rounded px-3 py-2 text-sm ${mine ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>
                          <p className="text-xs font-bold opacity-80">{m.senderName ?? m.sender}</p>
                          <p>{m.body}</p>
                          {m.cardType === 'doctor' && <div className="mt-1 rounded bg-surface p-2 text-foreground">{t('inbox.card_doctor')}</div>}
                          {m.cardType === 'calendar' && <div className="mt-1 rounded bg-surface p-2 text-foreground">{t('inbox.card_calendar')}</div>}
                          <p className="mt-1 text-[10px] opacity-70" dir="ltr">{new Date(m.createdAt).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <form className="flex gap-2" onSubmit={form.handleSubmit((v) => send.mutate(v))}>
                  <input className="input" {...form.register('body')} placeholder={t('inbox.reply')} />
                  <button type="submit" className="btn btn-primary">{t('inbox.send')}</button>
                </form>
              </>
            )}
          </section>
          <section className="card overflow-y-auto">
            {selected?.patient ? (
              <>
                <h2 className="font-bold">{selected.patient.name}</h2>
                <p className="mt-1 text-sm" dir="ltr">{selected.patient.phone}</p>
                <p className="mt-1 text-sm text-muted-foreground">{selected.channel} — <span className={`badge ${selected.status === 'OPEN' ? 'badge-success' : 'badge-muted'}`}>{selected.status === 'OPEN' ? t('status.open') : selected.status}</span></p>
                <Link href="/dashboard/emr/patients" className="btn btn-sm mt-3">{t('emr.patients')}</Link>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">{t('inbox.select')}</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
