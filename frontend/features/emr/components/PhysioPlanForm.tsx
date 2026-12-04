// PhysioPlanForm — pure UI form for a multi-visit treatment plan.
// Validation via Zod + React Hook Form; the mutation comes from hooks.
'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { t } from '@/lib/i18n';
import { planFormSchema, type PlanFormValues } from '../schemas/emr.schema';

export function PhysioPlanForm({
  defaults, onSubmit,
}: {
  defaults: PlanFormValues;
  onSubmit: (values: PlanFormValues) => void;
}) {
  const { register, handleSubmit } = useForm<PlanFormValues>({
    resolver: zodResolver(planFormSchema),
    defaultValues: defaults,
  });
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-2">
      <label className="block"><span>{t('emr.diagnosis')}</span>
        <input {...register('diagnosis')} className="w-full rounded border p-2" />
      </label>
      <label className="block"><span>{t('emr.sessions_planned')}</span>
        <input type="number" {...register('sessionsPlanned', { valueAsNumber: true })} className="w-full rounded border p-2" />
      </label>
      <button type="submit" className="rounded bg-primary px-4 py-2 text-primary-foreground">{t('emr.save')}</button>
    </form>
  );
}
