import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { PageSections } from '@/features/website';
import { fetchPublicPage } from '@/features/website';

// Per-clinic policy pages (privacy / terms / cancellation / refund /
// cookie) — each is a published Page with kind POLICY, ar/en via t().
export async function generateMetadata({ params }: { params: Promise<{ slug: string; pageSlug: string }> }): Promise<Metadata> {
  const { slug, pageSlug } = await params;
  const page = await fetchPublicPage(slug, pageSlug);
  return { title: page?.seoTitle ?? page?.title ?? 'Policy', description: page?.seoDescription ?? undefined };
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string; pageSlug: string }> }) {
  const { slug, pageSlug } = await params;
  const page = await fetchPublicPage(slug, pageSlug);
  if (!page) notFound();
  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">{page.title}</h1>
      <PageSections sections={page.body} />
    </div>
  );
}
