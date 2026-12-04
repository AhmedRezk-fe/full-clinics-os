// UI only — dashboard sidebar. Collapsible w-60/w-14 (useUiStore).
// Every module is visible in the nav: pages that exist link to them,
// pages not built yet render DISABLED with a "قريباً" badge — a visible
// product map, no dead links, no fake pages.
'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { t } from '@/lib/i18n';
import { useUiStore } from '@/lib/store';

interface NavItem {
  href?: string;
  labelKey: string;
}
interface NavGroup {
  groupKey: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    groupKey: 'shell.group_main',
    items: [
      { href: '/dashboard', labelKey: 'shell.overview' },
      { href: '/dashboard/inbox', labelKey: 'shell.inbox' },
      { href: '/dashboard/bookings', labelKey: 'shell.bookings' },
      { href: '/dashboard/emr/patients', labelKey: 'shell.patients' },
      { href: '/dashboard/emr/day-view', labelKey: 'shell.day_view' },
    ],
  },
  {
    groupKey: 'shell.group_money',
    items: [
      { href: '/dashboard/billing', labelKey: 'shell.billing' },
      { href: '/dashboard/finance', labelKey: 'shell.finance' },
    ],
  },
  {
    groupKey: 'shell.group_growth',
    items: [{ href: '/dashboard/campaigns', labelKey: 'shell.campaigns' }],
  },
  {
    groupKey: 'shell.group_clinical',
    items: [{ href: '/dashboard/emr/templates', labelKey: 'shell.templates' }],
  },
  {
    groupKey: 'shell.group_system',
    items: [
      { labelKey: 'shell.chatbot' },
      { labelKey: 'shell.knowledge' },
      { labelKey: 'shell.voice' },
      { labelKey: 'shell.integrations' },
      { labelKey: 'shell.analytics' },
      { labelKey: 'shell.reports' },
      { labelKey: 'shell.cases' },
      { href: '/dashboard/settings/addons', labelKey: 'shell.addons' },
      { labelKey: 'shell.help' },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen, setSidebarOpen } = useUiStore();
  return (
    <aside className={`flex h-full shrink-0 flex-col border-e border-border bg-surface transition-all ${sidebarOpen ? 'w-60' : 'w-14'}`}>
      <div className="flex h-14 items-center gap-2 border-b border-border px-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-primary text-lg font-bold text-primary-foreground" aria-hidden>
          C
        </span>
        {sidebarOpen && <span className="truncate text-sm font-bold">{t('shell.dashboard')}</span>}
        <button
          type="button"
          className="btn btn-ghost btn-sm ms-auto"
          aria-label={sidebarOpen ? t('shell.close_menu') : t('shell.menu')}
          onClick={() => setSidebarOpen(!sidebarOpen)}
        >
          {sidebarOpen ? '‹' : '›'}
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto p-2">
        {NAV_GROUPS.map((group) => (
          <div key={group.groupKey} className="mb-3">
            {sidebarOpen && <p className="px-2 py-1 text-xs font-medium text-muted-foreground">{t(group.groupKey)}</p>}
            <ul className="flex flex-col gap-0.5">
              {group.items.map((item) => {
                const active = item.href === '/dashboard' ? pathname === '/dashboard' : item.href !== undefined && pathname.startsWith(item.href);
                const label = t(item.labelKey);
                if (!item.href) {
                  return (
                    <li key={item.labelKey} title={label}>
                      <span className="flex items-center gap-2 rounded px-2 py-2 text-sm text-muted-foreground opacity-70">
                        <span className="truncate">{label}</span>
                        {sidebarOpen && <span className="badge badge-muted ms-auto">{t('shell.soon')}</span>}
                      </span>
                    </li>
                  );
                }
                return (
                  <li key={item.href} title={label}>
                    <Link
                      href={item.href}
                      className={`flex items-center gap-2 rounded px-2 py-2 text-sm ${active ? 'bg-primary font-bold text-primary-foreground' : 'text-foreground hover:bg-muted'}`}
                      aria-current={active ? 'page' : undefined}
                    >
                      <span className="truncate">{label}</span>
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
