// UI only — props in, JSX out. No fetch, no useQuery.
import Link from 'next/link';
import { t } from '@/lib/i18n';
import type { PublicTenant } from '../types/website.types';

export function ClinicHeader({ tenant }: { tenant: PublicTenant }) {
  const base = `/clinic/${tenant.slug}`;
  const style = tenant.brandColor ? { backgroundColor: tenant.brandColor } : undefined;
  return (
    <header className="border-b border-border">
      <div className="flex items-center justify-between px-4 py-3">
        <Link href={base} className="text-lg font-bold" style={tenant.brandColor ? { color: tenant.brandColor } : undefined}>
          {tenant.logoUrl ? <img src={tenant.logoUrl} alt={tenant.name} className="h-8" /> : tenant.name}
        </Link>
        <nav className="flex gap-4 text-sm">
          <Link href={`${base}/doctors`}>{t('website.doctors')}</Link>
          <Link href={`${base}/services`}>{t('website.services')}</Link>
          <Link href={`${base}/branches`}>{t('website.branches')}</Link>
          <Link href={`${base}/booking`} className="rounded bg-primary px-3 py-1 text-primary-foreground" style={style}>{t('website.book_now')}</Link>
        </nav>
      </div>
    </header>
  );
}
