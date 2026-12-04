// Dashboard EMR — Doctor Day View: today's appointments + patient summary.
// Composes the emr feature hooks/components only.
// Polish slice: doctor is a dropdown (never a raw id typed by hand).
'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { t } from '@/lib/i18n';
import { DayViewList, useDayView } from '@/features/emr';

export default function DayViewPage() {
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const { data: rows = [], isLoading } = useDayView(doctorId, date);
  const { data: directory } = useQuery({ queryKey: ['directory'], queryFn: api.directory });
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">{t('emr.day_view')}</h1>
      <div className="flex flex-wrap gap-2">
        <select className="select max-w-xs" value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
          <option value="">{t('common.choose')}</option>
          {(directory?.doctors ?? []).map((d) => <option key={d.id} value={d.id}>{d.name} — {d.specialty}</option>)}
        </select>
        <input type="date" className="input max-w-xs" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      {isLoading ? (
        <div className="flex flex-col gap-2"><div className="skeleton h-12 w-full" /><div className="skeleton h-12 w-full" /></div>
      ) : !doctorId ? (
        <div className="empty-state"><p>{t('emr.doctor')}</p></div>
      ) : (
        <DayViewList rows={rows} />
      )}
    </div>
  );
}
