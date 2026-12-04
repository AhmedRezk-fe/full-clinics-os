// BullMQ worker for reminder jobs. Run separately:
//   REDIS_URL=redis://localhost:6379 DATABASE_URL=... npx ts-node src/reminders/reminders.worker.ts
// The worker only marks the AppointmentReminder row SENT and logs the
// message — WhatsApp sending is a STUB until the WhatsApp API is wired.
import { Worker } from 'bullmq';
import { PrismaClient } from '@prisma/client';
import { buildReminderMessage } from './reminders.service';

const prisma = new PrismaClient();

export function startReminderWorker() {
  const connection = { url: process.env.REDIS_URL ?? 'redis://localhost:6379' } as never;
  return new Worker('reminders', async (job) => {
    const reminder = await prisma.appointmentReminder.findUnique({
      where: { id: job.data.reminderId },
      include: { appointment: { include: { patient: true, service: true } } },
    });
    if (!reminder || reminder.status !== 'PENDING') return { skipped: true };
    const message = buildReminderMessage(reminder.appointment.patient.name, reminder.appointment.service.name, reminder.appointment.startsAt, reminder.appointment.patient.locale);
    console.log(`[reminders-stub] send ${reminder.type} to ${reminder.appointment.patient.phone}: ${message}`);
    await prisma.appointmentReminder.update({ where: { id: reminder.id }, data: { status: 'SENT', sentAt: new Date() } });
    return { sent: true, reminderId: reminder.id };
  }, { connection });
}

if (require.main === module) {
  startReminderWorker();
  console.log('reminder worker started (stub WhatsApp send)');
}
