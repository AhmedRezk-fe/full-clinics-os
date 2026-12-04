// Bookings: day list (table) + actions + new-booking form + reschedule.
// Polish slice: dropdowns from the directory endpoint (no raw ids typed by
// hand), status as Arabic pills (never raw enums), loading skeletons,
// empty + error states. Telehealth consent is a real button (the old code
// rendered it as literal text inside a template string).
'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api, type Appointment } from '@/lib/api';
import { bookingFormSchema, normalizeDatetimeLocal, type BookingForm } from '@/lib/schemas';
import { statusLabel, statusPillClass } from '@/lib/status';
import { t } from '@/lib/i18n';

const ACTIONS: { action: string; label: string }[] = [
  { action: 'accept', label: 'booking.accept' },
  { action: 'reject', label: 'booking.reject' },
  { action: 'check-in', label: 'booking.check_in' },
  { action: 'complete', label: 'booking.complete' },
  { action: 'no-show', label: 'booking.no_show' },
  { action: 'cancel', label: 'booking.cancel' },
];

const rescheduleSchema = z.object({
  appointmentId: z.string().min(1),
  startsAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/, 'booking.invalid_time'),
  reason: z.string().min(1).max(300),
});

export default function BookingsPage() {
  const qc = useQueryClient();
  const [day, setDay] = useState(() => new Date().toISOString().slice(0, 10));
  const { data: bookings = [], isLoading, isError } = useQuery({ queryKey: ['bookings', day], queryFn: () => api.bookings() });
  const { data: directory } = useQuery({ queryKey: ['directory'], queryFn: api.directory });
  const act = useMutation({
    mutationFn: ({ id, action, body }: { id: string; action: string; body?: unknown }) => api.bookingAction(id, action, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bookings'] }),
  });
  const consent = useMutation({
    mutationFn: (id: string) => api.telehealthConsent(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bookings'] }),
  });
  const form = useForm<BookingForm>({ resolver: zodResolver(bookingFormSchema), defaultValues: { branchId: '', doctorId: '', serviceId: '', patientId: '', kind: 'IN_PERSON', sourceChannel: 'WEBSITE' } });
  const selectedDoctor = form.watch('doctorId');
  const create = useMutation({
    mutationFn: (v: BookingForm) => api.createBooking(v),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['bookings'] }); form.reset({ branchId: '', doctorId: '', serviceId: '', patientId: '', kind: 'IN_PERSON', sourceChannel: 'WEBSITE' }); },
  });
  const rescheduleForm = useForm<z.infer<typeof rescheduleSchema>>({ resolver: zodResolver(rescheduleSchema) });
  const reschedule = useMutation({
    mutationFn: (v: z.infer<typeof rescheduleSchema>) =>
      api.bookingAction(v.appointmentId, 'reschedule', { startsAt: normalizeDatetimeLocal(v.startsAt), reason: v.reason }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['bookings'] }); rescheduleForm.reset(); },
  });
  const kind = form.watch('kind');
  const todays = bookings.filter((b: Appointment) => b.startsAt.slice(0, 10) === day);
  const servicesForDoctor = (directory?.services ?? []).filter((s) => !selectedDoctor || s.doctorId === selectedDoctor);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">{t('booking.title')}</h1>
      <label className="text-sm">
        {t('booking.day')}
        <input className="input mt-1 max-w-xs" type="date" value={day} onChange={(e) => setDay(e.target.value)} />
      </label>
      {isLoading ? (
        <div className="flex flex-col gap-2"><div className="skeleton h-12 w-full" /><div className="skeleton h-12 w-full" /><div className="skeleton h-12 w-full" /></div>
      ) : isError ? (
        <div className="empty-state">
          <p>{t('common.error')}</p>
          <button type="button" className="btn btn-primary" onClick={() => qc.invalidateQueries({ queryKey: ['bookings'] })}>{t('common.retry')}</button>
        </div>
      ) : todays.length === 0 ? (
        <div className="empty-state">
          <p>{t('booking.empty')}</p>
        </div>
      ) : (
        <section className="card overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>{t('emr.patient')}</th>
                <th>{t('emr.doctor')}</th>
                <th>{t('emr.service')}</th>
                <th>{t('emr.date')}</th>
                <th>{t('emr.status')}</th>
                <th>{t('emr.telehealth')}</th>
                <th>{t('booking.title')}</th>
              </tr>
            </thead>
            <tbody>
              {todays.map((b: Appointment) => (
                <tr key={b.id}>
                  <td className="font-medium">{b.patient.name}</td>
                  <td>{b.doctor.name} <span className="text-muted-foreground">({b.doctor.specialty})</span></td>
                  <td>{b.service.name} — <span dir="ltr">{b.service.priceSar} {t('common.currency_sar')}</span>
                    {b.depositDueSar ? <span className="block text-xs text-muted-foreground">{t('emr.deposit_due')}: <span dir="ltr">{b.depositDueSar} {t('common.currency_sar')}</span></span> : null}
                  </td>
                  <td dir="ltr">{new Date(b.startsAt).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}</td>
                  <td>
                    <span className={`badge ${statusPillClass(b.status)}`}>{statusLabel(b.status)}</span>
                    <span className="badge badge-info ms-1">{b.sourceChannel}</span>
                    {b.kind === 'TELEHEALTH' && <span className="badge badge-info ms-1">{t('emr.telehealth')}</span>}
                  </td>
                  <td>
                    {b.kind === 'TELEHEALTH' && (
                      b.telehealthConsentAt ? <span className="text-xs text-muted-foreground">{t('emr.telehealth_consent_recorded')}</span>
                        : <button type="button" className="btn btn-sm" onClick={() => consent.mutate(b.id)}>{t('emr.telehealth_consent')}</button>
                    )}
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {ACTIONS.map(({ action, label }) => (
                        <button key={action} type="button" className="btn btn-sm" onClick={() => act.mutate({ id: b.id, action, body: action === 'reject' || action === 'cancel' ? { reason: t('booking.reason_staff'), ...(action === 'cancel' ? { cancelledBy: 'CLINIC' } : {}) } : {} })}>{t(label)}</button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section className="card">
        <h2 className="font-bold">{t('booking.new')}</h2>
        <form className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={form.handleSubmit((v) => create.mutate({ ...v, startsAt: normalizeDatetimeLocal(v.startsAt) }))}>
          <label className="text-sm">{t('emr.doctor')}
            <select className="select mt-1" {...form.register('doctorId')}>
              <option value="">{t('common.choose')}</option>
              {(directory?.doctors ?? []).map((d) => <option key={d.id} value={d.id}>{d.name} — {d.specialty}</option>)}
            </select>
          </label>
          <label className="text-sm">{t('emr.service')}
            <select className="select mt-1" {...form.register('serviceId')}>
              <option value="">{t('common.choose')}</option>
              {servicesForDoctor.map((s) => <option key={s.id} value={s.id}>{`${s.name} — ${s.priceSar} ${t('common.currency_sar')}`}</option>)}
            </select>
          </label>
          <label className="text-sm">{t('emr.patient')}
            <select className="select mt-1" {...form.register('patientId')}>
              <option value="">{t('common.choose')}</option>
              {(directory?.patients ?? []).map((p) => <option key={p.id} value={p.id}>{p.name} — {p.phone}</option>)}
            </select>
          </label>
          <label className="text-sm">{t('finance.branch')}
            <select className="select mt-1" {...form.register('branchId')}>
              <option value="">{t('common.choose')}</option>
              {(directory?.branches ?? []).map((br) => <option key={br.id} value={br.id}>{br.name} — {br.city}</option>)}
            </select>
          </label>
          <label className="text-sm">{t('emr.date')}
            <input className="input mt-1" type="datetime-local" {...form.register('startsAt')} />
          </label>
          <label className="text-sm">{t('emr.kind')}
            <select className="select mt-1" {...form.register('kind')}>
              <option value="IN_PERSON">{t('emr.in_person')}</option>
              <option value="TELEHEALTH">{t('emr.telehealth')}</option>
            </select>
          </label>
          {kind === 'TELEHEALTH' && (
            <label className="text-sm sm:col-span-2">{t('emr.meeting_link')}
              <input className="input mt-1" {...form.register('meetingLink')} dir="ltr" />
              <span className="text-xs text-muted-foreground">{t('emr.telehealth_stn_note')}</span>
            </label>
          )}
          <div className="sm:col-span-2">
            <button type="submit" className="btn btn-primary">{t('booking.book_now')}</button>
            {form.formState.errors.startsAt && <span className="ms-2 text-sm text-red-600">{t('booking.invalid_time')}</span>}
            {create.isError && <span className="ms-2 text-sm text-red-600">{t('booking.conflict')}</span>}
          </div>
        </form>
      </section>

      <section className="card">
        <h2 className="font-bold">{t('booking.reschedule')}</h2>
        <form className="mt-3 grid gap-3 sm:grid-cols-3" onSubmit={rescheduleForm.handleSubmit((v) => reschedule.mutate(v))}>
          <label className="text-sm">{t('emr.patient')}
            <select className="select mt-1" {...rescheduleForm.register('appointmentId')}>
              <option value="">{t('common.choose')}</option>
              {todays.map((b) => <option key={b.id} value={b.id}>{b.patient.name} — {new Date(b.startsAt).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}</option>)}
            </select>
          </label>
          <label className="text-sm">{t('emr.date')}
            <input className="input mt-1" type="datetime-local" {...rescheduleForm.register('startsAt')} />
          </label>
          <label className="text-sm">{t('booking.reason_staff')}
            <input className="input mt-1" {...rescheduleForm.register('reason')} />
          </label>
          <div className="sm:col-span-3">
            <button type="submit" className="btn">{t('booking.reschedule')}</button>
            {reschedule.isError && <span className="ms-2 text-sm text-red-600">{t('common.error')}</span>}
          </div>
        </form>
      </section>
    </div>
  );
}
