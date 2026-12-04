'use client';
// Dashboard EMR — Specialty Templates: 5 built-ins + clinic custom rows.
// Composes the emr feature hooks/components only.
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { t } from '@/lib/i18n';
import { useTemplates, useCreateTemplate, templateFormSchema, type TemplateFormValues } from '@/features/emr';

const SPECIALTIES = ['DENTAL', 'DERMATOLOGY', 'PHYSIOTHERAPY', 'PEDIATRICS', 'GENERAL'] as const;

export default function TemplatesPage() {
  const [specialty, setSpecialty] = useState<string>('');
  const { data: templates = [], isLoading } = useTemplates(specialty || undefined);
  const createTemplate = useCreateTemplate();
  const form = useForm<TemplateFormValues>({
    resolver: zodResolver(templateFormSchema),
    defaultValues: { name: '', specialty: 'DENTAL', schema: [{ key: '', label: '', type: 'text' }] },
  });
  return (
    <main className="flex flex-col gap-4 p-4">
      <h1 className="text-xl font-bold">{t('emr.templates')}</h1>
      <label className="text-sm">{t('emr.specialty')}
        <select className="ml-2 rounded border p-2" value={specialty} onChange={(e) => setSpecialty(e.target.value)}>
          <option value="">—</option>
          {SPECIALTIES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </label>
      {isLoading ? <p>{t('common.loading')}</p> : templates.length === 0 ? <p>{t('emr.empty')}</p> : (
        <ul className="space-y-2">
          {templates.map((tpl) => (
            <li key={tpl.id} className="rounded border p-3">
              <div className="font-bold">{tpl.name} — {tpl.specialty}</div>
              <div className="text-sm text-muted-foreground">
                {tpl.builtIn ? t('emr.built_in') : t('emr.custom')} — {tpl.schema.map((f) => f.label).join(', ')}
              </div>
            </li>
          ))}
        </ul>
      )}
      <section className="rounded border p-4">
        <h2 className="font-bold">{t('emr.new_template')}</h2>
        <form onSubmit={form.handleSubmit((v) => createTemplate.mutate(v))} className="space-y-2">
          <input className="w-full rounded border p-2" placeholder={t('emr.template')} {...form.register('name')} />
          <select className="w-full rounded border p-2" {...form.register('specialty')}>
            {SPECIALTIES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <input className="w-full rounded border p-2" placeholder="key" {...form.register('schema.0.key')} />
          <input className="w-full rounded border p-2" placeholder="label" {...form.register('schema.0.label')} />
          <button type="submit" className="rounded bg-primary px-4 py-2 text-primary-foreground">{t('emr.save')}</button>
        </form>
      </section>
    </main>
  );
}
