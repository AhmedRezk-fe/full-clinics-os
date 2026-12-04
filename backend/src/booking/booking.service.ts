import { ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

// Pure helpers — unit-tested without a DB (see booking.service.spec.ts).
export interface Slot { startsAt: Date; endsAt: Date }
export function overlaps(a: Slot, b: Slot): boolean {
  return a.startsAt < b.endsAt && b.startsAt < a.endsAt;
}
export function hasConflict(existing: Slot[], start: Date, end: Date): boolean {
  return existing.some((s) => overlaps(s, { startsAt: start, endsAt: end }));
}
/** Tenant scope: every query MUST include tenantId. Never trust the client. */
export function tenantScope(tenantId: string, branchId?: string) {
  return branchId ? { tenantId, branchId } : { tenantId };
}

// Statuses that BLOCK a slot. RESCHEDULED is included defensively: legacy
// rows may still carry it (audit fix — reschedule() used to set it, which
// made the new slot look free to create()/availability()).
export const ACTIVE_STATUSES = ['PENDING', 'DOCTOR_ACCEPTED', 'CHECKED_IN', 'RESCHEDULED'] as const;
export type AppointmentStatusLike = 'PENDING' | 'DOCTOR_ACCEPTED' | 'DOCTOR_REJECTED' | 'CANCELLED' | 'RESCHEDULED' | 'CHECKED_IN' | 'NO_SHOW' | 'COMPLETED';
export interface BlockingAppointment extends Slot { status: string }
export function isSlotBlocked(existing: BlockingAppointment[], start: Date, end: Date): boolean {
  return hasConflict(existing.filter((a) => (ACTIVE_STATUSES as readonly string[]).includes(a.status)), start, end);
}

// State machine (audit fix): not every transition is legal. Accepting a
// cancelled appointment, completing a pending one, etc. are rejected (422).
export const ALLOWED_TRANSITIONS: Record<AppointmentStatusLike, AppointmentStatusLike[]> = {
  PENDING: ['DOCTOR_ACCEPTED', 'DOCTOR_REJECTED', 'CANCELLED'],
  DOCTOR_ACCEPTED: ['CHECKED_IN', 'CANCELLED'],
  DOCTOR_REJECTED: [],
  CANCELLED: [],
  RESCHEDULED: ['DOCTOR_ACCEPTED', 'CHECKED_IN', 'CANCELLED'],
  CHECKED_IN: ['COMPLETED', 'NO_SHOW', 'CANCELLED'],
  NO_SHOW: [],
  COMPLETED: [],
};
export function canTransition(from: string, to: string): boolean {
  return (ALLOWED_TRANSITIONS[from as AppointmentStatusLike] ?? []).includes(to as AppointmentStatusLike);
}

const ACTIVE = ACTIVE_STATUSES;

@Injectable()
export class BookingService {
  constructor(private prisma: PrismaService) {}

  private async mustOwn(tenantId: string, id: string) {
    const appt = await this.prisma.appointment.findFirst({ where: { id, tenantId } });
    if (!appt) throw new NotFoundException('appointment not found in this tenant');
    return appt;
  }

  list(tenantId: string, branchId?: string, doctorId?: string) {
    return this.prisma.appointment.findMany({
      where: { ...tenantScope(tenantId, branchId), ...(doctorId ? { doctorId } : {}) },
      include: { doctor: true, service: true, patient: true },
      orderBy: { startsAt: 'asc' },
    });
  }

  async availability(tenantId: string, doctorId: string, date: string, durationMin: number) {
    const day = new Date(`${date}T00:00:00`);
    if (day.getDay() === 5) return { date, slots: [], note: 'friday-closed' }; // Friday
    const busy = await this.prisma.appointment.findMany({
      where: { tenantId, doctorId, status: { in: [...ACTIVE] },
        startsAt: { gte: day, lt: new Date(day.getTime() + 86400000) } },
    });
    const slots: string[] = [];
    for (let h = 9; h < 21; h++) for (const m of [0, 30]) {
      const start = new Date(day.getTime() + (h * 60 + m) * 60000);
      const end = new Date(start.getTime() + durationMin * 60000);
      if (end.getHours() >= 21 && end.getMinutes() > 0) continue;
      if (!hasConflict(busy, start, end)) slots.push(start.toISOString());
    }
    return { date, slots };
  }

  async create(tenantId: string, input: { branchId: string; doctorId: string; serviceId: string; patientId: string; startsAt: string; sourceChannel?: string }) {
    const service = await this.prisma.service.findFirst({ where: { id: input.serviceId, tenantId } });
    if (!service) throw new NotFoundException('service not found in this tenant');
    const start = new Date(input.startsAt);
    const end = new Date(start.getTime() + service.durationMin * 60000);
    const busy = await this.prisma.appointment.findMany({
      where: { tenantId, doctorId: input.doctorId, status: { in: [...ACTIVE] } },
    });
    if (hasConflict(busy, start, end)) throw new ConflictException('doctor is already booked at this time');
    const appt = await this.prisma.appointment.create({
      data: { tenantId, branchId: input.branchId, doctorId: input.doctorId, serviceId: input.serviceId, patientId: input.patientId, startsAt: start, endsAt: end, sourceChannel: (input.sourceChannel as never) ?? 'WEBSITE' },
    });
    await this.history(tenantId, appt.id, null, 'PENDING', 'system', 'created');
    return appt;
  }

  private history(tenantId: string, appointmentId: string, fromStatus: string | null, toStatus: string, actor: string, reason?: string) {
    return this.prisma.appointmentHistory.create({ data: { tenantId, appointmentId, fromStatus: fromStatus as never, toStatus: toStatus as never, actor, reason } });
  }

  private async transition(tenantId: string, id: string, to: never, actor: string, reason?: string, extra: Record<string, unknown> = {}) {
    const appt = await this.mustOwn(tenantId, id);
    if (!canTransition(appt.status as string, to as string)) {
      throw new UnprocessableEntityException(`cannot move appointment from ${appt.status} to ${to}`);
    }
    const updated = await this.prisma.appointment.update({ where: { id }, data: { status: to, ...extra } });
    await this.history(tenantId, id, appt.status as never, to, actor, reason);
    return updated;
  }

  accept(id: string, tenantId: string, actor: string) { return this.transition(tenantId, id, 'DOCTOR_ACCEPTED' as never, actor); }
  reject(id: string, tenantId: string, actor: string, reason: string) { return this.transition(tenantId, id, 'DOCTOR_REJECTED' as never, actor, reason); }
  checkIn(id: string, tenantId: string, actor: string) { return this.transition(tenantId, id, 'CHECKED_IN' as never, actor); }
  complete(id: string, tenantId: string, actor: string) { return this.transition(tenantId, id, 'COMPLETED' as never, actor); }
  noShow(id: string, tenantId: string, actor: string) { return this.transition(tenantId, id, 'NO_SHOW' as never, actor); }

  async cancel(id: string, tenantId: string, actor: string, cancelledBy: string, reason: string) {
    const updated = await this.transition(tenantId, id, 'CANCELLED' as never, actor, reason, { cancelledBy: cancelledBy as never, cancelReason: reason });
    await this.offerWaitlist(tenantId, updated.branchId, updated.doctorId); // freed slot -> waitlist
    return updated;
  }

  async reschedule(id: string, tenantId: string, actor: string, startsAt: string, reason: string) {
    const appt = await this.mustOwn(tenantId, id);
    // Only live appointments can move. The status is KEPT (audit fix):
    // setting RESCHEDULED used to make the new slot look free, because
    // RESCHEDULED was not in the blocking set — a double-booking hole.
    // The old time is preserved in the history entry instead.
    if (!['PENDING', 'DOCTOR_ACCEPTED', 'RESCHEDULED'].includes(appt.status as string)) {
      throw new UnprocessableEntityException(`cannot reschedule appointment in status ${appt.status}`);
    }
    const service = await this.prisma.service.findFirst({ where: { id: appt.serviceId, tenantId } });
    const start = new Date(startsAt);
    const end = new Date(start.getTime() + (service?.durationMin ?? 30) * 60000);
    const busy = await this.prisma.appointment.findMany({ where: { tenantId, doctorId: appt.doctorId, status: { in: [...ACTIVE] }, id: { not: id } } });
    if (hasConflict(busy, start, end)) throw new ConflictException('doctor is already booked at this time');
    const oldStartsAt = appt.startsAt;
    const updated = await this.prisma.appointment.update({ where: { id }, data: { startsAt: start, endsAt: end } });
    await this.history(tenantId, id, appt.status as never, appt.status as never, actor, `rescheduled from ${oldStartsAt.toISOString()} to ${start.toISOString()}: ${reason}`);
    return updated;
  }

  async offerWaitlist(tenantId: string, branchId: string, doctorId: string) {
    const first = await this.prisma.waitlistEntry.findFirst({ where: { tenantId, branchId, doctorId, status: 'WAITING' }, orderBy: { createdAt: 'asc' } });
    if (first) await this.prisma.waitlistEntry.update({ where: { id: first.id }, data: { status: 'OFFERED' } });
    return first;
  }

  joinWaitlist(tenantId: string, input: { branchId: string; patientId: string; doctorId?: string; serviceId?: string; preferredDate?: string }) {
    return this.prisma.waitlistEntry.create({ data: { tenantId, branchId: input.branchId, patientId: input.patientId, doctorId: input.doctorId, serviceId: input.serviceId, preferredDate: input.preferredDate ? new Date(input.preferredDate) : null } });
  }
}
