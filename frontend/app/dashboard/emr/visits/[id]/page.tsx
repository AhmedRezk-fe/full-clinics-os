// Dashboard EMR — visit detail page (server component: awaits route params).
import { VisitClient } from './client';

export default async function VisitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <VisitClient visitId={id} />;
}
