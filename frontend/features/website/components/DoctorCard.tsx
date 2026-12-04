// UI only — doctor card (photo placeholder, specialty, book button).
import Link from 'next/link';
import { t } from '@/lib/i18n';
import type { PublicDoctor } from '../types/website.types';

export function DoctorCard({ slug, doctor }: { slug: string; doctor: PublicDoctor }) {
  return (
    <article className="rounded border border-border p-4">
      <div className="mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-muted text-2xl" aria-hidden>
        {doctor.name.replace(/^د\.?\s*/, '').charAt(0)}
      </div>
      <h3 className="font-bold">{doctor.name}</h3>
      <p className="text-sm text-muted-foreground">{doctor.specialty}</p>
      <Link href={`/clinic/${slug}/doctors/${doctor.id}`} className="mt-2 inline-block text-sm text-primary">{t('website.doctor_profile')}</Link>
      <Link href={`/clinic/${slug}/booking?doctorId=${doctor.id}`} className="mt-2 block rounded bg-primary px-3 py-1 text-center text-sm text-primary-foreground">{t('website.book_now')}</Link>
    </article>
  );
}
