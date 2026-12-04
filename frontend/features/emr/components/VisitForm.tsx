// VisitForm — pure UI form for a SOAP visit (create or edit a draft).
// Validation via Zod + React Hook Form; the mutation comes from hooks.
'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { t } from '@/lib/i18n';
import { visitFormSchema, type VisitFormValues } from '../schemas/emr.schema';

export function VisitForm({
  defaults, onSubmit,
}: {
  defaults: VisitFormValues;
  onSubmit: (values: VisitFormValues) => void;
}) {
  const { register, handleSubmit, formState: { errors } } = useForm<VisitFormValues>({
    resolver: zodResolver(visitFormSchema),
    defaultValues: defaults,
  });
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      <label className="block">
        <span>{t('emr.subjective')}</span>
        <textarea {...register('subjective')} className="w-full rounded border p-2" rows={2} />
      </label>
      <label className="block">
        <span>{t('emr.objective')}</span>
        <textarea {...register('objective')} className="w-full rounded border p-2" rows={2} />
      </label>
      <label className="block">
        <span>{t('emr.assessment')}</span>
        <textarea {...register('assessment')} className="w-full rounded border p-2" rows={2} />
      </label>
      <label className="block">
        <span>{t('emr.plan')}</span>
        <textarea {...register('plan')} className="w-full rounded border p-2" rows={2} />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block"><span>{t('emr.hr')}</span>
          <input type="number" {...register('vitals.hr', { valueAsNumber: true })} className="w-full rounded border p-2" />
          {errors.vitals?.hr && <span className="text-xs text-red-600">20–250</span>}
        </label>
        <label className="block"><span>{t('emr.temp')}</span>
          <input type="number" step="0.1" {...register('vitals.tempC', { valueAsNumber: true })} className="w-full rounded border p-2" />
        </label>
        <label className="block"><span>{t('emr.weight')}</span>
          <input type="number" step="0.1" {...register('vitals.weightKg', { valueAsNumber: true })} className="w-full rounded border p-2" />
        </label>
        <label className="block"><span>{t('emr.height')}</span>
          <input type="number" {...register('vitals.heightCm', { valueAsNumber: true })} className="w-full rounded border p-2" />
        </label>
      </div>
      <button type="submit" className="rounded bg-primary px-4 py-2 text-primary-foreground">{t('emr.save')}</button>
    </form>
  );
}
