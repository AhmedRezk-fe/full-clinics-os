'use client';
// Dashboard EMR — Doctor Day View: today's appointments + patient summary.
// Composes the emr feature hooks/components only.
import { useState } from 'react';
import { t } from '@/lib/i18n';
import { DayViewList, useDayView } from '@/features/emr';

export default function DayViewPage() {
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const { data: rows = [], isLoading } = useDayView(doctorId, date);
  return (
    <main className="flex flex-col gap-4 p-4">
      <h1 className="text-xl font-bold">{t('emr.day_view')}</h1>
      <div className="flex gap-2">
        <input className="rounded border p-2" value={doctorId} onChange={(e) => setDoctorId(e.target.value)} placeholder={t('emr.doctor')} />
        <input type="date" className="rounded border p-2" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      {isLoading ? <p>{t('common.loading')}</p> : <DayViewList rows={rows} />}
    </main>
  );
}
