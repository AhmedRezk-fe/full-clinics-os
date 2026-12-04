// Chat widget — R1 redesign (prototype: white circle launcher with violet
// outline, proactive bubble, dark-navy header panel, white bot bubbles,
// bright-blue user bubbles, pill composer).
// Wiring: backend ONLY via api.aiChat (POST /api/v1/ai/chat, JWT) — the
// frontend never calls the AI service directly. A public visitor has no
// token, so a failed call is NOT faked: the widget shows the offline
// fallback + a contact link. The anonymous widget endpoint is a follow-up
// (see the R1 plan); the component must never pretend the AI replied.
'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { t } from '@/lib/i18n';
import { Icon } from './icons';
import { chatBotReply } from './classes';

interface ChatMsg {
  from: 'bot' | 'user';
  text: string;
}

export function ChatWidget({ contactHref = '/contact' }: { contactHref?: string }) {
  const [open, setOpen] = useState(false);
  const [showProactive, setShowProactive] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setShowProactive(true), 1200);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (open && messages.length === 0) {
      setMessages([{ from: 'bot', text: t('ui.chat_greeting') }]);
    }
  }, [open, messages.length]);

  const send = async () => {
    const text = input.trim();
    if (!text || sending) return;
    setInput('');
    setSending(true);
    setMessages((m) => [...m, { from: 'user', text }]);
    try {
      const res = await api.aiChat({ message: text, channel: 'WEBSITE' });
      const kind = chatBotReply(res);
      setMessages((m) => [...m, { from: 'bot', text: t(kind === 'booked' ? 'ui.chat_booked' : 'ui.chat_reply') }]);
    } catch {
      setOffline(true);
      setMessages((m) => [...m, { from: 'bot', text: t('ui.chat_offline') }]);
    } finally {
      setSending(false);
    }
  };

  if (!open) {
    return (
      <div className="fixed bottom-6 end-6 z-50 flex items-end gap-3">
        {showProactive && (
          <button
            type="button"
            className="hidden rounded-2xl border border-border bg-surface p-3 text-start shadow-violet sm:block"
            onClick={() => setOpen(true)}
          >
            <p className="text-sm font-bold">{t('ui.chat_title')}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="h-2 w-2 rounded-full bg-success" aria-hidden />
              {t('ui.typically_responds')}
            </p>
          </button>
        )}
        <button
          type="button"
          aria-label={t('ui.chat_title')}
          onClick={() => setOpen(true)}
          className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-violet bg-surface text-violet shadow-violet transition-transform hover:-translate-y-0.5"
        >
          <Icon name="message" size={24} />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-6 end-6 z-50 flex h-[500px] w-[380px] max-w-[calc(100vw-3rem)] flex-col overflow-hidden rounded-[20px] border border-border bg-surface shadow-violet">
      <header className="flex items-center gap-3 bg-navy px-4 py-3 text-white">
        <span className="relative flex h-9 w-9 items-center justify-center rounded-full gradient-bg text-sm font-bold" aria-hidden>
          C
          <span className="absolute -bottom-0.5 -end-0.5 h-3 w-3 rounded-full border-2 border-navy bg-success" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold">{t('ui.chat_title')}</span>
          <span className="block text-xs text-slate-400">{t('ui.online_now')}</span>
        </span>
        <button type="button" aria-label={t('ui.minimise')} onClick={() => setOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white">
          <Icon name="chevron-down" size={16} />
        </button>
        <button type="button" aria-label={t('ui.close')} onClick={() => setOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white">
          <Icon name="x" size={16} />
        </button>
      </header>
      <div className="flex flex-1 flex-col gap-2 overflow-y-auto bg-wash p-3">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
              m.from === 'bot' ? 'self-start border border-border bg-surface' : 'self-end bg-blue text-white'
            }`}
          >
            {m.text}
          </div>
        ))}
        {offline && (
          <Link href={contactHref} className="btn btn-primary btn-sm self-start">
            {t('ui.contact_us')}
          </Link>
        )}
        {sending && (
          <div className="self-start rounded-2xl border border-border bg-surface px-3 py-2 text-sm text-muted-foreground">…</div>
        )}
      </div>
      <div className="flex items-center gap-2 border-t border-border bg-surface p-3">
        <button type="button" aria-label={t('ui.chat_title')} className="text-muted-foreground">
          <Icon name="paperclip" size={18} />
        </button>
        <input
          className="input input-pill h-10 flex-1"
          value={input}
          placeholder={t('ui.chat_placeholder')}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void send();
          }}
        />
        <button type="button" aria-label={t('ui.chat_send')} onClick={() => void send()} disabled={sending} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full gradient-bg text-white shadow-violet disabled:opacity-50">
          <Icon name="send" size={18} />
        </button>
      </div>
    </div>
  );
}
