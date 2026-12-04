import type { Metadata } from 'next';
import Link from 'next/link';
import { t } from '@/lib/i18n';
import { DoctorCard, ServiceCard, BranchCard, PageSections } from '@/features/website';
import { fetchPublicBranches, fetchPublicDoctors, fetchPublicPage, fetchPublicServices, fetchPublicSite } from '@/features/website';

// Clinic home — server-side SEO (generateMetadata) + public data.
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = await fetchPublicPage(slug, 'home');
  const site = await fetchPublicSite(slug);
  return {
    title: page?.seoTitle ?? site?.name ?? 'Clinic',
    description: page?.seoDescription ?? undefined,
    keywords: page?.seoKeywords ?? undefined,
  };
}

export default async function ClinicHome({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [site, page, doctors, services, branches] = await Promise.all([
    fetchPublicSite(slug), fetchPublicPage(slug, 'home'), fetchPublicDoctors(slug), fetchPublicServices(slug), fetchPublicBranches(slug),
  ]);
  if (!site) return <p>{t('website.not_found')}</p>;
  return (
    <div className="flex flex-col gap-6">
      <section>
        <h1 className="text-2xl font-bold">{page?.title ?? site.name}</h1>
        {page && <PageSections sections={page.body} />}
        <p className="mt-2 text-sm text-muted-foreground">{t('website.offline_note')}</p>
      </section>
      <section>
        <h2 className="mb-2 font-bold">{t('website.services')}</h2>
        {services?.length ? <div className="grid gap-3 sm:grid-cols-2">{services.slice(0, 4).map((s) => <ServiceCard key={s.id} slug={slug} service={s} />)}</div> : <p className="text-sm text-muted-foreground">{t('website.services_empty')}</p>}
        <Link href={`/clinic/${slug}/services`} className="text-sm text-primary">{t('website.services')} →</Link>
      </section>
      <section>
        <h2 className="mb-2 font-bold">{t('website.doctors')}</h2>
        {doctors?.length ? <div className="grid gap-3 sm:grid-cols-2">{doctors.slice(0, 4).map((d) => <DoctorCard key={d.id} slug={slug} doctor={d} />)}</div> : <p className="text-sm text-muted-foreground">{t('website.doctors_empty')}</p>}
      </section>
      <section>
        <h2 className="mb-2 font-bold">{t('website.branches')}</h2>
        {branches?.length ? <div className="grid gap-3 sm:grid-cols-2">{branches.map((b) => <BranchCard key={b.id} branch={b} showMap={false} />)}</div> : <p className="text-sm text-muted-foreground">{t('website.branches_empty')}</p>}
      </section>
    </div>
  );
}
