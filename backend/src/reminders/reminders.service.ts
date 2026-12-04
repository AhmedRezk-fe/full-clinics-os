import { Injectable, NotFoundException } from '@nestjs/common';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';

// Pure helpers — unit-tested without a DB (see reminders.service.spec.ts).
export const REMINDER_HOURS_BEFORE = [24, 2] as const; // Wittify pattern: day-before + hours-before.
export function reminderTimes(startsAt: Date): { type: 'REMINDER_24H' | 'REMINDER_2H'; scheduledFor: Date }[] {
  return [
    { type: 'REMINDER_24H', scheduledFor: new Date(startsAt.getTime() - 24 * 3600 * 1000) },
    { type: 'REMINDER_2H', scheduledFor: new Date(startsAt.getTime() - 2 * 3600 * 1000) },
  ];
}
export function buildReminderMessage(patientName: string, serviceName: string, startsAt: Date, locale = 'ar-SA'): string {
  const when = startsAt.toLocaleString(locale, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  return locale === 'en'
    ? `Hi ${patientName}, reminder: your ${serviceName} appointment is ${when}. Reply 1 to confirm, 2 to reschedule.`
    : `أهلاً ${patientName}، تذكير: موعدك (${serviceName}) يوم ${when}. رد بـ 1 للتأكيد، أو 2 لتغيير الموعد.`;
}
/** No-show recovery: message the patient 2h after the missed appointment,
 *  once only, offering rebooking. Returns false if too early / already sent. */
export function shouldRecoverNoShow(appointmentStartsAt: Date, now: Date, alreadySent: boolean): boolean {
  if (alreadySent) return false;
  return now.getTime() >= appointmentStartsAt.getTime() + 2 * 3600 * 1000;
}

// Reminders: DB rows are the audit trail; BullMQ jobs mirror them.
// WhatsApp sending itself is a STUB in this slice — the worker logs the
// message instead of calling the WhatsApp API (no real API wiring yet).
@Injectable()
export class RemindersService {
  constructor(private prisma: PrismaService) {}
  private queue: Queue | null = null;

  private getQueue(): Queue | null {
    if (!process.env.REDIS_URL) return null; // no Redis in tests / sandbox
    if (!this.queue) this.queue = new Queue('reminders', { connection: { url: process.env.REDIS_URL } as never });
    return this.queue;
  }

  /** Schedule 24h + 2h reminders when an appointment is created. Idempotent:
   *  the (appointmentId, type) unique index means a second call is a no-op. */
  async scheduleForAppointment(tenantId: string, appointmentId: string) {
    const appt = await this.prisma.appointment.findFirst({ where: { id: appointmentId, tenantId }, include: { patient: true, service: true } });
    if (!appt) throw new NotFoundException('appointment not found in this tenant');
    const rows = [];
    for (const r of reminderTimes(appt.startsAt)) {
      const row = await this.prisma.appointmentReminder.upsert({
        where: { appointmentId_type: { appointmentId, type: r.type } },
        update: {},
        create: { tenantId, appointmentId, type: r.type, scheduledFor: r.scheduledFor },
      });
      rows.push(row);
      const queue = this.getQueue();
      if (queue) await queue.add(r.type, { tenantId, appointmentId, reminderId: row.id }, { delay: Math.max(0, r.scheduledFor.getTime() - Date.now()) });
    }
    return rows;
  }

  listForAppointment(tenantId: string, appointmentId: string) {
    return this.prisma.appointmentReminder.findMany({ where: { tenantId, appointmentId }, orderBy: { scheduledFor: 'asc' } });
  }

  async recoverNoShow(tenantId: string, appointmentId: string, now = new Date()) {
    const appt = await this.prisma.appointment.findFirst({ where: { id: appointmentId, tenantId }, include: { patient: true, service: true } });
    if (!appt) throw new NotFoundException('appointment not found in this tenant');
    const existing = await this.prisma.appointmentReminder.findUnique({ where: { appointmentId_type: { appointmentId, type: 'NO_SHOW_RECOVERY' } } });
    if (!shouldRecoverNoShow(appt.startsAt, now, !!existing)) return { sent: false, reason: existing ? 'already-sent' : 'too-early' };
    const message = buildReminderMessage(appt.patient.name, appt.service.name, appt.startsAt, appt.patient.locale);
    // STUB: log instead of sending via WhatsApp. Real send = WhatsApp API.
    console.log(`[reminders-stub] no-show recovery for appointment ${appointmentId}: ${message}`);
    return this.prisma.appointmentReminder.create({
      data: { tenantId, appointmentId, type: 'NO_SHOW_RECOVERY', scheduledFor: now, status: 'SENT', sentAt: now, template: 'no_show_recovery' },
    });
  }
}
