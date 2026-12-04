import { notFound } from 'next/navigation';
import { BranchCard } from '@/features/website';
import { fetchPublicBranch } from '@/features/website';

export default async function BranchPage({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const branch = await fetchPublicBranch(slug, id);
  if (!branch) notFound();
  return <BranchCard branch={branch} />;
}
