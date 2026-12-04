import Link from 'next/link';
import { notFound } from 'next/navigation';
import { t } from '@/lib/i18n';
import { fetchPublicDoctor } from '@/features/website';

export default async function DoctorPage({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const doctor = await fetchPublicDoctor(slug, id);
  if (!doctor) notFound();
  return (
    <div>
      <h1 className="text-xl font-bold">{doctor.name}</h1>
      <p className="text-muted-foreground">{doctor.specialty}</p>
      <Link href={`/clinic/${slug}/booking?doctorId=${doctor.id}`} className="mt-4 inline-block rounded bg-primary px-3 py-2 text-primary-foreground">
        {t('website.book_now')}
      </Link>
    </div>
  );
}
