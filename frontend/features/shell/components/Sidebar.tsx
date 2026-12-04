// UI only — dashboard sidebar. Collapsible 232px / 56px (useUiStore).
// R1 redesign (prototype): light surface, small-caps group labels, SVG
// icons, ACTIVE item = lavender pill + violet end-edge bar (never a solid
// primary block). Brand card on top; the multi-tenant switcher is a later
// slice, so the card shows the CLADE brand only — no fake clinic switcher.
// Every module is visible in the nav: pages that exist link to them,
// pages not built yet render DISABLED with a "قريباً" badge — a visible
// product map, no dead links, no fake pages.
'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { t } from '@/lib/i18n';
import { useUiStore } from '@/lib/store';
import { Icon, type IconName } from '@/features/ui';

interface NavItem {
  href?: string;
  labelKey: string;
  icon: IconName;
}
interface NavGroup {
  groupKey: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    groupKey: 'shell.group_main',
    items: [
      { href: '/dashboard', labelKey: 'shell.overview', icon: 'home' },
      { href: '/dashboard/inbox', labelKey: 'shell.inbox', icon: 'message' },
      { href: '/dashboard/bookings', labelKey: 'shell.bookings', icon: 'calendar' },
      { href: '/dashboard/emr/patients', labelKey: 'shell.patients', icon: 'users' },
      { href: '/dashboard/emr/day-view', labelKey: 'shell.day_view', icon: 'clock' },
    ],
  },
  {
    groupKey: 'shell.group_money',
    items: [
      { href: '/dashboard/billing', labelKey: 'shell.billing', icon: 'file-text' },
      { href: '/dashboard/finance', labelKey: 'shell.finance', icon: 'wallet' },
    ],
  },
  {
    groupKey: 'shell.group_growth',
    items: [{ href: '/dashboard/campaigns', labelKey: 'shell.campaigns', icon: 'megaphone' }],
  },
  {
    groupKey: 'shell.group_clinical',
    items: [{ href: '/dashboard/emr/templates', labelKey: 'shell.templates', icon: 'stethoscope' }],
  },
  {
    groupKey: 'shell.group_system',
    items: [
      { labelKey: 'shell.chatbot', icon: 'sparkles' },
      { labelKey: 'shell.knowledge', icon: 'file-text' },
      { labelKey: 'shell.voice', icon: 'mic' },
      { labelKey: 'shell.integrations', icon: 'globe' },
      { labelKey: 'shell.analytics', icon: 'activity' },
      { labelKey: 'shell.reports', icon: 'file-text' },
      { labelKey: 'shell.cases', icon: 'shield' },
      { href: '/dashboard/settings/addons', labelKey: 'shell.addons', icon: 'plus' },
      { labelKey: 'shell.help', icon: 'phone' },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen, setSidebarOpen } = useUiStore();
  return (
    <aside className={`flex h-full shrink-0 flex-col border-e border-border bg-surface transition-all ${sidebarOpen ? 'w-[232px]' : 'w-14'}`}>
      <div className="flex h-16 items-center gap-2 border-b border-border px-3">
        {/* Product-switcher card (prototype): lav tint + chevron. Static
            display only — the switcher menu is a later slice (the shell has
            no tenant name available; the brand is shown, never a fake clinic). */}
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl bg-lav px-2 py-1.5">
          <span className="gradient-bg flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg font-extrabold text-white shadow-violet" aria-hidden>
            C
          </span>
          {sidebarOpen && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-extrabold">CLADE</span>
              <span className="block truncate text-[11px] text-muted-foreground">{t('shell.dashboard')}</span>
            </span>
          )}
          {sidebarOpen && <Icon name="chevron-down" size={16} className="shrink-0 text-muted-foreground" />}
        </div>
        <button
          type="button"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-wash"
          aria-label={sidebarOpen ? t('ui.close_menu') : t('ui.menu')}
          onClick={() => setSidebarOpen(!sidebarOpen)}
        >
          <Icon name="chevron-left" size={16} className={sidebarOpen ? '' : 'rotate-180'} />
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto p-2">
        {NAV_GROUPS.map((group) => (
          <div key={group.groupKey} className="mb-4">
            {sidebarOpen && (
              <p className="px-2 pb-1.5 pt-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{t(group.groupKey)}</p>
            )}
            <ul className="flex flex-col gap-0.5">
              {group.items.map((item) => {
                const active = item.href === '/dashboard' ? pathname === '/dashboard' : item.href !== undefined && pathname.startsWith(item.href);
                const label = t(item.labelKey);
                if (!item.href) {
                  return (
                    <li key={item.labelKey} title={label}>
                      <span className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm text-muted-foreground opacity-70">
                        <Icon name={item.icon} size={18} className="shrink-0" />
                        {sidebarOpen && (
                          <>
                            <span className="truncate">{label}</span>
                            <span className="badge badge-muted ms-auto">{t('shell.soon')}</span>
                          </>
                        )}
                      </span>
                    </li>
                  );
                }
                return (
                  <li key={item.href} title={label}>
                    <Link
                      href={item.href}
                      className={`relative flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm transition-colors ${
                        active ? 'bg-lav font-bold text-violet' : 'text-foreground hover:bg-wash'
                      }`}
                      aria-current={active ? 'page' : undefined}
                    >
                      {active && <span className="absolute inset-y-2 end-0 w-[3px] rounded-full bg-violet" aria-hidden />}
                      <Icon name={item.icon} size={18} className="shrink-0" />
                      {sidebarOpen && <span className="truncate">{label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
