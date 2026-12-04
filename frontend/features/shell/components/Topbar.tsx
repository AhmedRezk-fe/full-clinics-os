// UI only — dashboard topbar (h-16): pill search (nav-jump), green
// availability pill, real KPI pills (open conversations + pending bookings),
// gradient "حجز جديد" CTA, theme toggle, language selector, notifications
// (REAL counts + lists — open conversations and today's pending bookings),
// user menu with logout.
// R1 redesign (prototype): pill inputs, SVG icons, 20px dropdowns.
'use client';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ThemeToggle } from '@/components/theme-toggle';
import { api, setAccessToken, tokenPayload } from '@/lib/api';
import { t } from '@/lib/i18n';
import { NAV_GROUPS } from './Sidebar';
import { useNotifications } from '../hooks/use-notifications';
import { Icon, LanguageSelector, Pill } from '@/features/ui';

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

  const initial = (user?.email ?? '؟').charAt(0).toUpperCase();

  return (
    <header className="flex h-16 shrink-0 items-center gap-3 border-b border-border bg-surface/90 px-4 backdrop-blur sm:px-6">
      <div className="relative w-72 max-w-full">
        <span className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden>
          <Icon name="search" size={17} />
        </span>
        <input
          className="input input-pill ps-10"
          value={query}
          placeholder={t('shell.search')}
          onChange={(e) => { setQuery(e.target.value); setShowSearch(true); }}
          onFocus={() => setShowSearch(true)}
          onBlur={() => setTimeout(() => setShowSearch(false), 150)}
        />
        {showSearch && query.trim() !== '' && (
          <div className="absolute inset-x-0 top-12 z-20 rounded-[20px] border border-border bg-surface p-1.5 shadow-violet">
            {searchResults.length === 0 ? (
              <p className="p-3 text-sm text-muted-foreground">{t('shell.search_empty')}</p>
            ) : (
              searchResults.map((r) => (
                <button
                  key={r.href}
                  type="button"
                  className="block w-full rounded-xl px-3 py-2 text-start text-sm hover:bg-wash"
                  onMouseDown={() => { setQuery(''); router.push(r.href); }}
                >
                  {r.label}
                </button>
              ))
            )}
          </div>
        )}
      </div>
      <div className="hidden items-center gap-2 lg:flex">
        <Pill tone="success" dot>{t('ui.available')}</Pill>
        <Pill tone="info">
          <Icon name="message" size={13} />
          <span className="ms-1" dir="ltr">{openConvs.length}</span>
        </Pill>
        <Pill tone="warning">
          <Icon name="calendar" size={13} />
          <span className="ms-1" dir="ltr">{pendingToday.length}</span>
        </Pill>
      </div>
      <div className="ms-auto flex items-center gap-2">
        <a href="/dashboard/bookings" className="btn btn-primary hidden sm:inline-flex">
          <Icon name="plus" size={16} />
          {t('ui.new_booking')}
        </a>
        <ThemeToggle />
        <LanguageSelector />
        <div className="relative">
          <button
            type="button"
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors hover:bg-wash"
            aria-label={t('ui.notifications')}
            onClick={() => { setShowBell(!showBell); setShowUser(false); }}
          >
            <Icon name="bell" size={18} />
            {notifCount > 0 && (
              <span className="absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-bold text-white" dir="ltr">
                {notifCount}
              </span>
            )}
          </button>
          {showBell && (
            <div className="absolute end-0 top-12 z-20 w-80 rounded-[20px] border border-border bg-surface p-2 shadow-violet">
              <p className="px-2 py-1 text-sm font-bold">{t('ui.notifications')}</p>
              {notifCount === 0 ? (
                <p className="p-2 text-sm text-muted-foreground">{t('ui.notifications_empty')}</p>
              ) : (
                <>
                  {pendingToday.map((b) => (
                    <button key={b.id} type="button" className="block w-full rounded-xl px-2 py-1.5 text-start text-sm hover:bg-wash" onClick={() => router.push('/dashboard/bookings')}>
                      {t('shell.pending_bookings')}: {b.patient.name} — {new Date(b.startsAt).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                    </button>
                  ))}
                  {openConvs.map((c) => (
                    <button key={c.id} type="button" className="block w-full rounded-xl px-2 py-1.5 text-start text-sm hover:bg-wash" onClick={() => router.push('/dashboard/inbox')}>
                      {t('shell.open_conversations')}: {c.patient?.name ?? c.channel} ({c.channel})
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
        <div className="relative">
          <button
            type="button"
            aria-label={user?.email ?? '—'}
            onClick={() => { setShowUser(!showUser); setShowBell(false); }}
            className="gradient-bg flex h-10 w-10 items-center justify-center rounded-full text-sm font-extrabold text-white shadow-violet"
          >
            {initial}
          </button>
          {showUser && (
            <div className="absolute end-0 top-12 z-20 w-60 rounded-[20px] border border-border bg-surface p-2 shadow-violet">
              <p className="truncate px-2 py-1 text-sm font-bold">{user?.email ?? '—'}</p>
              <p className="px-2 py-1 text-xs text-muted-foreground">{user?.role ?? ''}</p>
              <button type="button" className="btn btn-ghost w-full justify-start" onClick={doLogout}>
                <Icon name="logout" size={16} />
                {t('ui.logout')}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
