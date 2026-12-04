import { t } from '@/lib/i18n';
import { PageSections } from '@/features/website';
import { fetchPublicPage } from '@/features/website';

// Contact — renders the clinic's published 'contact' page, or a fallback
// with the WhatsApp button note (WhatsApp number comes from the page body).
export default async function ContactPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await fetchPublicPage(slug, 'contact');
  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">{page?.title ?? t('website.contact')}</h1>
      {page ? <PageSections sections={page.body} /> : <p className="text-sm text-muted-foreground">{t('website.whatsapp_us')}</p>}
    </div>
  );
}
