import { t } from '@/lib/i18n';
import { ServiceCard } from '@/features/website';
import { fetchPublicServices } from '@/features/website';

export default async function ServicesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const services = await fetchPublicServices(slug);
  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">{t('website.services')}</h1>
      {!services?.length && <p className="text-sm text-muted-foreground">{t('website.services_empty')}</p>}
      <div className="grid gap-3 sm:grid-cols-2">{services?.map((s) => <ServiceCard key={s.id} slug={slug} service={s} />)}</div>
    </div>
  );
}
