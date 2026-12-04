// Dashboard EMR — Patients list (new in the polish slice; the sidebar
// linked here but no list page existed). Table with name/phone/city/last
// visit; each row links to the patient file. Clinical roles only — the
// backend enforces it (403 for receptionist/finance).
'use client';
import Link from 'next/link';
import { t } from '@/lib/i18n';
import { usePatients } from '@/features/emr';

export default function PatientsPage() {
  const { data: patients = [], isLoading, isError } = usePatients();
  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="skeleton h-8 w-48" />
        <div className="skeleton h-64 w-full" />
      </div>
    );
  }
  if (isError) {
    return (
      <div className="empty-state">
        <p>{t('common.error')}</p>
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>{t('common.retry')}</button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">{t('emr.patients')}</h1>
      {patients.length === 0 ? (
        <div className="empty-state">
          <p>{t('emr.empty_patients')}</p>
        </div>
      ) : (
        <section className="card">
          <table className="table">
            <thead>
              <tr>
                <th>{t('emr.patient')}</th>
                <th>{t('emr.phone')}</th>
                <th>{t('emr.city')}</th>
                <th>{t('emr.last_visit')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {patients.map((p) => (
                <tr key={p.id}>
                  <td className="font-medium">{p.name}</td>
                  <td dir="ltr">{p.phone}</td>
                  <td>{p.city ?? '—'}</td>
                  <td>{p.lastVisitAt ? new Date(p.lastVisitAt).toLocaleDateString('ar-SA') : '—'}</td>
                  <td>
                    <Link href={`/dashboard/emr/patients/${p.id}`} className="btn btn-sm">{t('emr.open_file')}</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
