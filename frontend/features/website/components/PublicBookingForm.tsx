'use client';
// UI only — public booking form. Data comes from props; the mutation lives
// in hooks/use-public-site. Submits a PENDING booking request (the doctor
// still has to accept it, Slice 1 flow).
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { t } from '@/lib/i18n';
import { normalizeDatetimeLocal } from '@/lib/schemas';
import { publicBookingFormSchema, type PublicBookingForm as Form } from '../schemas/website.schema';
import { useRequestBooking } from '../hooks/use-public-site';
import type { PublicBranch, PublicDoctor, PublicService } from '../types/website.types';

export function PublicBookingForm({ slug, branches, doctors, services, defaultDoctorId, defaultServiceId }: {
  slug: string; branches: PublicBranch[]; doctors: PublicDoctor[]; services: PublicService[];
  defaultDoctorId?: string; defaultServiceId?: string;
}) {
  const req = useRequestBooking(slug);
  const form = useForm<Form>({
    resolver: zodResolver(publicBookingFormSchema),
    defaultValues: { branchId: branches[0]?.id ?? '', doctorId: defaultDoctorId ?? '', serviceId: defaultServiceId ?? '', name: '', phone: '', startsAt: '' },
  });
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={form.handleSubmit((v) => req.mutate({ ...v, startsAt: normalizeDatetimeLocal(v.startsAt) }))}
    >
      <label>{t('website.choose_branch')}
        <select className="w-full rounded border border-border bg-background p-2" {...form.register('branchId')}>
          {branches.map((b) => <option key={b.id} value={b.id}>{b.name} — {b.city}</option>)}
        </select>
      </label>
      <label>{t('website.choose_doctor')}
        <select className="w-full rounded border border-border bg-background p-2" {...form.register('doctorId')}>
          <option value="">{t('website.choose_doctor')}</option>
          {doctors.map((d) => <option key={d.id} value={d.id}>{d.name} — {d.specialty}</option>)}
        </select>
      </label>
      <label>{t('website.choose_service')}
        <select className="w-full rounded border border-border bg-background p-2" {...form.register('serviceId')}>
          <option value="">{t('website.choose_service')}</option>
          {services.map((s) => <option key={s.id} value={s.id}>{s.name} — {s.priceSar} {t('common.currency_sar')}</option>)}
        </select>
      </label>
      <input className="rounded border border-border bg-background p-2" placeholder={t('website.your_name')} {...form.register('name')} />
      <input className="rounded border border-border bg-background p-2" placeholder={t('website.your_phone')} dir="ltr" {...form.register('phone')} />
      <label>{t('website.date_time')}
        <input type="datetime-local" className="w-full rounded border border-border bg-background p-2" {...form.register('startsAt')} />
      </label>
      {req.isError && <p className="text-sm text-red-500">{(req.error as Error).message}</p>}
      {req.isSuccess && <p className="text-sm">{t('website.booked_ok')} — {t('website.booked_pending')}</p>}
      <button type="submit" disabled={req.isPending} className="rounded bg-primary px-3 py-2 text-primary-foreground">
        {t('website.book_now')}
      </button>
    </form>
  );
}
