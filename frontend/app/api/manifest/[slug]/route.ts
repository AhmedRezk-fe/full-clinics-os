import { NextResponse } from 'next/server';
import { fetchPublicSite, DEFAULT_BRAND_COLOR } from '@/features/website';

// Per-tenant PWA manifest — name + colors come from the clinic's branding.
// Icons are placeholders (/icon-192.png, /icon-512.png) until the clinic
// uploads its logo/icons in Settings → Branding (follow-up: logo upload).
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = await fetchPublicSite(slug);
  if (!site) return NextResponse.json({ error: 'clinic not found' }, { status: 404 });
  const color = site.brandColor ?? DEFAULT_BRAND_COLOR;
  return NextResponse.json({
    name: site.name,
    short_name: site.name,
    description: site.name,
    start_url: `/clinic/${site.slug}`,
    scope: `/clinic/${site.slug}`,
    display: 'standalone',
    orientation: 'portrait',
    background_color: color,
    theme_color: color,
    lang: site.locale,
    dir: site.locale === 'en' ? 'ltr' : 'rtl',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  });
}
