import { t } from '@/lib/i18n';
import { PageSections } from '@/features/website';
import { fetchPublicPage } from '@/features/website';

// FAQ — renders the clinic's published 'faq' page, or a fallback.
export default async function FaqPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await fetchPublicPage(slug, 'faq');
  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">{page?.title ?? t('website.faq')}</h1>
      {page ? <PageSections sections={page.body} /> : <p className="text-sm text-muted-foreground">{t('website.not_found')}</p>}
    </div>
  );
}
