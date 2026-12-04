// Dashboard EMR — patient file page (server component: awaits route params).
import { PatientFileClient } from './client';

export default async function PatientFilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PatientFileClient patientId={id} />;
}
