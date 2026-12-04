'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { api, type Appointment } from '@/lib/api';
import { bookingFormSchema, normalizeDatetimeLocal, type BookingForm } from '@/lib/schemas';
import { t } from '@/lib/i18n';

// Bookings: calendar (day list) + list + accept / reject / cancel /
// reschedule / check-in / no-show / complete. All data via TanStack Query.
const ACTIONS: { action: string; label: string }[] = [
  { action: 'accept', label: 'booking.accept' },
  { action: 'reject', label: 'booking.reject' },
  { action: 'check-in', label: 'booking.check_in' },
  { action: 'complete', label: 'booking.complete' },
  { action: 'no-show', label: 'booking.no_show' },
  { action: 'cancel', label: 'booking.cancel' },
];

export default function BookingsPage() {
  const qc = useQueryClient();
  const [day, setDay] = useState(() => new Date().toISOString().slice(0, 10));
  const { data: bookings = [], isLoading } = useQuery({ queryKey: ['bookings', day], queryFn: () => api.bookings() });
  const act = useMutation({
    mutationFn: ({ id, action, body }: { id: string; action: string; body?: unknown }) => api.bookingAction(id, action, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bookings'] }),
  });
  const consent = useMutation({
    mutationFn: (id: string) => api.telehealthConsent(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bookings'] }),
  });
  const form = useForm<BookingForm>({ resolver: zodResolver(bookingFormSchema) });
  const kind = form.watch('kind');
  const create = useMutation({
    mutationFn: (v: BookingForm) => api.createBooking(v),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['bookings'] }); form.reset(); },
  });
  const todays = bookings.filter((b: Appointment) => b.startsAt.slice(0, 10) === day);
  return (
    <main>
      <h1>{t('booking.title')}</h1>
      <label>{t('booking.day')}<input type="date" value={day} onChange={(e) => setDay(e.target.value)} /></label>
      {isLoading ? <p>{t('common.loading')}</p> : todays.length === 0 ? <p>{t('booking.empty')}</p> : (
        <ul>{todays.map((b: Appointment) => (
          <li key={b.id}>
            <strong>{b.patient.name}</strong> — {b.doctor.name} ({b.doctor.specialty}) — {b.service.name} — {b.service.priceSar} {t('common.currency_sar')}{b.depositDueSar ? ` — ${t('emr.deposit_due')}: ${b.depositDueSar} ${t('common.currency_sar')}` : ''} — {new Date(b.startsAt).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })} — {b.status} — {b.sourceChannel}
            {b.kind === 'TELEHEALTH' && <span> — {t('emr.telehealth')}{b.meetingLink ? ` (${b.meetingLink})` : ''}{b.telehealthConsentAt ? ` — ${t('emr.telehealth_consent_recorded')}` : ` — <button onClick={() => consent.mutate(b.id)}>{t('emr.telehealth_consent')}</button>`}</span>}
            {ACTIONS.map(({ action, label }) => (
              <button key={action} onClick={() => act.mutate({ id: b.id, action, body: action === 'reject' || action === 'cancel' ? { reason: t('booking.reason_staff'), ...(action === 'cancel' ? { cancelledBy: 'CLINIC' } : {}) } : {} })}>{t(label)}</button>
            ))}
          </li>))}</ul>
      )}
      <section>
        <h2>{t('booking.new')}</h2>
        <form onSubmit={form.handleSubmit((v) => create.mutate({ ...v, startsAt: normalizeDatetimeLocal(v.startsAt) }))}>
          <input {...form.register('doctorId')} placeholder={t('booking.doctor_id')} />
          <input {...form.register('serviceId')} placeholder={t('booking.service_id')} />
          <input {...form.register('patientId')} placeholder={t('booking.patient_id')} />
          <input {...form.register('branchId')} placeholder={t('booking.branch_id')} />
          <input type="datetime-local" {...form.register('startsAt')} />
          <select {...form.register('kind')}>
            <option value="IN_PERSON">{t('emr.in_person')}</option>
            <option value="TELEHEALTH">{t('emr.telehealth')}</option>
          </select>
          {kind === 'TELEHEALTH' && (
            <>
              <input {...form.register('meetingLink')} placeholder={t('emr.meeting_link')} />
              <p className="text-xs text-muted-foreground">{t('emr.telehealth_stn_note')}</p>
            </>
          )}
          <button type="submit">{t('booking.book_now')}</button>
          {form.formState.errors.startsAt && <span>{t('booking.invalid_time')}</span>}
          {create.isError && <span>{t('booking.conflict')}</span>}
        </form>
      </section>
    </main>
  );
}
