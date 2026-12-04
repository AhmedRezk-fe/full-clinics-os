// Dashboard layout — auth guard + shell. Every dashboard page renders
// inside <DashboardShell> (sidebar + topbar). Unauthenticated visits are
// redirected to /login: first the in-memory token, then one refresh via the
// HTTP-only cookie (survives a page reload), then /login.
'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardShell } from '@/features/shell';
import { ensureSession } from '@/features/auth';
import { t } from '@/lib/i18n';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    ensureSession().then((ok) => {
      if (!alive) return;
      if (ok) setReady(true);
      else router.replace('/login');
    });
    return () => {
      alive = false;
    };
  }, [router]);
  if (!ready) {
    return (
      <div className="flex h-screen flex-col gap-3 p-4">
        <div className="skeleton h-14 w-full" />
        <div className="skeleton h-24 w-full" />
        <div className="skeleton h-64 w-full" />
        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
      </div>
    );
  }
  return <DashboardShell>{children}</DashboardShell>;
}
