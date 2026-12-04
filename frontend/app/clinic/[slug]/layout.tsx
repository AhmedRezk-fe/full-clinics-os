import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { ClinicHeader, BottomNav, InstallPrompt } from '@/features/website';
import { fetchPublicSite, DEFAULT_BRAND_COLOR } from '@/features/website';

// Clinic website layout — public, per-tenant theme + logo. Pages are
// dynamic (force-dynamic) so the build never fetches a clinic that does
// not exist yet.
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const site = await fetchPublicSite(slug);
  return {
    title: site?.name ?? 'Clinic',
    manifest: `/api/manifest/${encodeURIComponent(slug)}`,
    themeColor: site?.brandColor ?? DEFAULT_BRAND_COLOR,
  };
}

export default async function ClinicLayout({ children, params }: { children: ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = await fetchPublicSite(slug);
  if (!site) notFound();
  return (
    <div className="pb-16">
      <ClinicHeader tenant={site} />
      <main className="mx-auto max-w-3xl p-4">{children}</main>
      <InstallPrompt />
      <BottomNav slug={site.slug} />
    </div>
  );
}
