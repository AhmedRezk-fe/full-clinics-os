// UI only — service card (name, duration, price, book button).
import Link from 'next/link';
import { t } from '@/lib/i18n';
import type { PublicService } from '../types/website.types';

export function ServiceCard({ slug, service }: { slug: string; service: PublicService }) {
  return (
    <article className="rounded border border-border p-4">
      <h3 className="font-bold">{service.name}</h3>
      <p className="text-sm text-muted-foreground">{service.durationMin} {t('website.duration_min')}</p>
      <p className="mt-1 font-bold">{service.priceSar} {t('common.currency_sar')}</p>
      <Link href={`/clinic/${slug}/booking?serviceId=${service.id}`} className="mt-2 block rounded bg-primary px-3 py-1 text-center text-sm text-primary-foreground">{t('website.book_now')}</Link>
    </article>
  );
}
