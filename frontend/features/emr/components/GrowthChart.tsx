// GrowthChart — pure UI: pediatrics growth table + vaccine list + add form.
// No fetch, no useQuery; data + onAdd come from the page via hooks.
'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { t } from '@/lib/i18n';
import { growthFormSchema, type GrowthFormValues } from '../schemas/emr.schema';
import type { GrowthRecord } from '../types/emr.types';

export function GrowthChart({
  records, branchId, patientId, onAdd,
}: {
  records: GrowthRecord[];
  branchId: string;
  patientId: string;
  onAdd: (values: GrowthFormValues) => void;
}) {
  const { register, handleSubmit, reset } = useForm<GrowthFormValues>({
    resolver: zodResolver(growthFormSchema),
    defaultValues: { branchId, patientId },
  });
  return (
    <div className="space-y-3">
      <h3 className="font-bold">{t('emr.growth_chart')}</h3>
      {records.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('emr.empty')}</p>
      ) : (
        <table className="w-full text-sm">
          <thead><tr><th>{t('emr.date')}</th><th>{t('emr.weight')}</th><th>{t('emr.height')}</th><th>{t('emr.vaccine')}</th></tr></thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.id} className="border-t">
                <td>{r.date.slice(0, 10)}</td>
                <td>{r.weightKg ?? '—'}</td>
                <td>{r.heightCm ?? '—'}</td>
                <td>{r.vaccine ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <form onSubmit={handleSubmit((v) => { onAdd(v); reset({ branchId, patientId }); })} className="flex flex-wrap gap-2">
        <input type="number" step="0.1" {...register('weightKg', { valueAsNumber: true })} placeholder={t('emr.weight')} className="w-28 rounded border p-2" />
        <input type="number" {...register('heightCm', { valueAsNumber: true })} placeholder={t('emr.height')} className="w-28 rounded border p-2" />
        <input {...register('vaccine')} placeholder={t('emr.vaccine')} className="w-32 rounded border p-2" />
        <button type="submit" className="rounded bg-primary px-4 py-2 text-primary-foreground">{t('emr.save')}</button>
      </form>
    </div>
  );
}
