'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { api } from '@/lib/api';
import { messageSchema } from '@/lib/schemas';
import { useInboxStore } from '@/lib/store';
import { t } from '@/lib/i18n';

// Inbox: 3 panels — conversations | chat | patient details.
// Rich cards (doctor / calendar) render inside the chat thread.
const AI_MODES = ['AI_ACTIVE', 'AI_SUGGEST_ONLY', 'HUMAN_TAKEOVER', 'AI_PAUSED'] as const;

export default function InboxPage() {
  const qc = useQueryClient();
  const { selectedConversationId, selectConversation } = useInboxStore();
  const { data: conversations = [] } = useQuery({ queryKey: ['conversations'], queryFn: api.conversations });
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
    <main style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 1fr', gap: 16 }}>
      <section>
        <h1>{t('inbox.title')}</h1>
        <ul>{conversations.map((c) => (
          <li key={c.id}><button onClick={() => selectConversation(c.id)}>
            {c.patient?.name ?? c.channel} — {c.channel} — {c.aiMode}
          </button></li>))}</ul>
      </section>
      <section>
        {selected && (
          <>
            <p>{t('inbox.ai_mode')}: <select value={selected.aiMode} onChange={(e) => mode.mutate(e.target.value)}>
              {AI_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select></p>
            <ul>{messages.map((m) => (
              <li key={m.id}><strong>{m.senderName ?? m.sender}:</strong> {m.body}
                {m.cardType === 'doctor' && <div>{t('inbox.card_doctor')}</div>}
                {m.cardType === 'calendar' && <div>{t('inbox.card_calendar')}</div>}
              </li>))}</ul>
            <form onSubmit={form.handleSubmit((v) => send.mutate(v))}>
              <input {...form.register('body')} placeholder={t('inbox.reply')} />
              <button type="submit">{t('inbox.send')}</button>
            </form>
          </>
        )}
      </section>
      <section>
        {selected?.patient && <><h2>{selected.patient.name}</h2><p>{selected.patient.phone}</p><p>{selected.channel} — {selected.status}</p></>}
      </section>
    </main>
  );
}
