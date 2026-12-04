// UI only — dashboard topbar (h-14): global search (nav-jump), theme
// toggle, language selector, notifications (REAL counts + lists — open
// conversations and today's pending bookings), user menu with logout.
'use client';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ThemeToggle } from '@/components/theme-toggle';
import { api, setAccessToken, tokenPayload } from '@/lib/api';
import { ALL_LOCALES, getLocale, setLocale, t, type Locale } from '@/lib/i18n';
import { NAV_GROUPS } from './Sidebar';
import { useNotifications } from '../hooks/use-notifications';

const LOCALE_LABELS: Record<Locale, string> = {
  'ar-SA': 'العربية (السعودية)',
  'ar-SA-Hejazi': 'العربية (حجازي)',
  'ar-EG': 'العربية (مصرية)',
  'ar-AE': 'العربية (إماراتية)',
  ar: 'العربية',
  en: 'English',
};

export function Topbar() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [showBell, setShowBell] = useState(false);
  const [showUser, setShowUser] = useState(false);
  const { pendingToday, openConvs, notifCount } = useNotifications();
  const user = tokenPayload();

  const searchResults = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    const out: { href: string; label: string }[] = [];
    for (const group of NAV_GROUPS) {
      for (const item of group.items) {
        if (!item.href) continue;
        const label = t(item.labelKey);
        if (label.includes(q)) out.push({ href: item.href, label });
      }
    }
    return out;
  }, [query]);

  const doLogout = async () => {
    try {
      await api.logout();
    } catch {
      // Logout is best-effort: the local token is cleared either way.
    }
    setAccessToken(null);
    router.push('/login');
  };

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-surface px-4">
      <div className="relative w-64 max-w-full">
        <input
          className="input"
          value={query}
          placeholder={t('shell.search')}
          onChange={(e) => { setQuery(e.target.value); setShowSearch(true); }}
          onFocus={() => setShowSearch(true)}
          onBlur={() => setTimeout(() => setShowSearch(false), 150)}
        />
        {showSearch && query.trim() !== '' && (
          <div className="absolute inset-x-0 top-11 z-20 rounded border border-border bg-surface shadow">
            {searchResults.length === 0 ? (
              <p className="p-3 text-sm text-muted-foreground">{t('shell.search_empty')}</p>
            ) : (
              searchResults.map((r) => (
                <button
                  key={r.href}
                  type="button"
                  className="block w-full px-3 py-2 text-start text-sm hover:bg-muted"
                  onMouseDown={() => { setQuery(''); router.push(r.href); }}
                >
                  {r.label}
                </button>
              ))
            )}
          </div>
        )}
      </div>
      <div className="ms-auto flex items-center gap-1">
        <ThemeToggle />
        <select
          className="select w-auto"
          aria-label={t('shell.language')}
          value={getLocale()}
          onChange={(e) => setLocale(e.target.value as Locale)}
        >
          {ALL_LOCALES.map((l) => (
            <option key={l} value={l}>{LOCALE_LABELS[l]}</option>
          ))}
        </select>
        <div className="relative">
          <button type="button" className="btn btn-ghost" aria-label={t('shell.notifications')} onClick={() => { setShowBell(!showBell); setShowUser(false); }}>
            🔔 {notifCount > 0 && <span className="badge badge-danger">{notifCount}</span>}
          </button>
          {showBell && (
            <div className="absolute end-0 top-11 z-20 w-72 rounded border border-border bg-surface p-2 shadow">
              <p className="px-2 py-1 text-sm font-bold">{t('shell.notifications')}</p>
              {notifCount === 0 ? (
                <p className="p-2 text-sm text-muted-foreground">{t('shell.notifications_empty')}</p>
              ) : (
                <>
                  {pendingToday.map((b) => (
                    <button key={b.id} type="button" className="block w-full rounded px-2 py-1 text-start text-sm hover:bg-muted" onClick={() => router.push('/dashboard/bookings')}>
                      {t('shell.pending_bookings')}: {b.patient.name} — {new Date(b.startsAt).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                    </button>
                  ))}
                  {openConvs.map((c) => (
                    <button key={c.id} type="button" className="block w-full rounded px-2 py-1 text-start text-sm hover:bg-muted" onClick={() => router.push('/dashboard/inbox')}>
                      {t('shell.open_conversations')}: {c.patient?.name ?? c.channel} ({c.channel})
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
        <div className="relative">
          <button type="button" className="btn btn-ghost" onClick={() => { setShowUser(!showUser); setShowBell(false); }}>
            {user?.email ?? '—'}
          </button>
          {showUser && (
            <div className="absolute end-0 top-11 z-20 w-56 rounded border border-border bg-surface p-2 shadow">
              <p className="truncate px-2 py-1 text-sm font-bold">{user?.email ?? '—'}</p>
              <p className="px-2 py-1 text-xs text-muted-foreground">{user?.role ?? ''}</p>
              <button type="button" className="btn btn-ghost w-full" onClick={doLogout}>{t('shell.logout')}</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
