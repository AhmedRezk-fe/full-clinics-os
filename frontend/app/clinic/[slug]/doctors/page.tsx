import { t } from '@/lib/i18n';
import { DoctorCard } from '@/features/website';
import { fetchPublicDoctors } from '@/features/website';

export default async function DoctorsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const doctors = await fetchPublicDoctors(slug);
  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">{t('website.doctors')}</h1>
      {!doctors?.length && <p className="text-sm text-muted-foreground">{t('website.doctors_empty')}</p>}
      <div className="grid gap-3 sm:grid-cols-2">{doctors?.map((d) => <DoctorCard key={d.id} slug={slug} doctor={d} />)}</div>
    </div>
  );
}
