import Link from 'next/link';
import { notFound } from 'next/navigation';
import { t } from '@/lib/i18n';
import { fetchPublicService } from '@/features/website';

export default async function ServicePage({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const service = await fetchPublicService(slug, id);
  if (!service) notFound();
  return (
    <div>
      <h1 className="text-xl font-bold">{service.name}</h1>
      <p className="text-muted-foreground">{service.durationMin} {t('website.duration_min')}</p>
      <p className="mt-1 font-bold">{service.priceSar} {t('common.currency_sar')}</p>
      <Link href={`/clinic/${slug}/booking?serviceId=${service.id}`} className="mt-4 inline-block rounded bg-primary px-3 py-2 text-primary-foreground">
        {t('website.book_now')}
      </Link>
    </div>
  );
}
