import { t } from '@/lib/i18n';
import { PublicBookingForm } from '@/features/website';
import { fetchPublicBranches, fetchPublicDoctors, fetchPublicServices } from '@/features/website';

// Public booking — server component fetches the lists, the client form
// (features/website) submits the request. No auth on this page.
export default async function ClinicBookingPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ doctorId?: string; serviceId?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const [branches, doctors, services] = await Promise.all([
    fetchPublicBranches(slug), fetchPublicDoctors(slug), fetchPublicServices(slug),
  ]);
  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">{t('website.booking')}</h1>
      <PublicBookingForm
        slug={slug}
        branches={branches ?? []} doctors={doctors ?? []} services={services ?? []}
        defaultDoctorId={sp.doctorId} defaultServiceId={sp.serviceId}
      />
    </div>
  );
}
