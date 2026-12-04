import { t } from '@/lib/i18n';
import { BranchCard } from '@/features/website';
import { fetchPublicBranches } from '@/features/website';

export default async function BranchesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const branches = await fetchPublicBranches(slug);
  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">{t('website.branches')}</h1>
      {!branches?.length && <p className="text-sm text-muted-foreground">{t('website.branches_empty')}</p>}
      <div className="grid gap-3 sm:grid-cols-2">{branches?.map((b) => <BranchCard key={b.id} branch={b} />)}</div>
    </div>
  );
}
