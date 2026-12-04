import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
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

// Per-service deposit (Slice 4a, No-show protection): fixed amount wins,
// else pct of the service price; 0 when the service has no deposit.
// (The helper lives here — booking domain — not in the EMR feature, so the
// top-level booking module does not import a feature module.)
export function depositDue(
  service: { depositRequired: boolean; depositAmountSar?: number | null; depositPct?: number | null },
  priceSar: number,
): number {
  if (!service.depositRequired) return 0;
  if (service.depositAmountSar !== undefined && service.depositAmountSar !== null) {
    if (service.depositAmountSar < 0) throw new BadRequestException('deposit amount must be >= 0');
    return service.depositAmountSar;
  }
  if (service.depositPct !== undefined && service.depositPct !== null) {
    if (service.depositPct < 0 || service.depositPct > 100) throw new BadRequestException('deposit percent must be 0-100');
    return Math.round((priceSar * service.depositPct) / 100);
  }
  return 0;
}

// Recurring series dates: WEEKLY +7d, TWICE_WEEKLY +3/+4d alternating
// (e.g. Sun/Wed), MONTHLY +1 month. Pure date math, unit-tested.
export type SeriesFrequencyLike = 'WEEKLY' | 'TWICE_WEEKLY' | 'MONTHLY';
export function seriesDates(startDate: Date, frequency: SeriesFrequencyLike, occurrences: number): Date[] {
  const out: Date[] = [];
  let cur = new Date(startDate);
  for (let i = 0; i < occurrences; i++) {
    out.push(new Date(cur));
    if (frequency === 'WEEKLY') cur = new Date(cur.getTime() + 7 * 86400000);
    else if (frequency === 'MONTHLY') { const d = new Date(cur); d.setMonth(d.getMonth() + 1); cur = d; }
    else cur = new Date(cur.getTime() + (i % 2 === 0 ? 3 : 4) * 86400000);
  }
  return out;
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

  async list(tenantId: string, branchId?: string, doctorId?: string) {
    const rows = await this.prisma.appointment.findMany({
      where: { ...tenantScope(tenantId, branchId), ...(doctorId ? { doctorId } : {}) },
      include: { doctor: true, service: true, patient: true },
      orderBy: { startsAt: 'asc' },
    });
    return rows.map((a) => ({ ...a, depositDueSar: depositDue(a.service, a.service.priceSar) }));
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

  async create(tenantId: string, input: { branchId: string; doctorId: string; serviceId: string; patientId: string; startsAt: string; sourceChannel?: string; kind?: string; meetingLink?: string }) {
    // Slice 4b (Telehealth): a video consultation needs a meeting link.
    // Saudi telehealth rules require VIDEO — never audio-only — so a
    // telehealth booking without a link is rejected (422), not stored.
    if ((input.kind ?? 'IN_PERSON') === 'TELEHEALTH' && !input.meetingLink) {
      throw new UnprocessableEntityException('a telehealth appointment requires a meeting link');
    }
    const service = await this.prisma.service.findFirst({ where: { id: input.serviceId, tenantId } });
    if (!service) throw new NotFoundException('service not found in this tenant');
    const start = new Date(input.startsAt);
    const end = new Date(start.getTime() + service.durationMin * 60000);
    const busy = await this.prisma.appointment.findMany({
      where: { tenantId, doctorId: input.doctorId, status: { in: [...ACTIVE] } },
    });
    if (hasConflict(busy, start, end)) throw new ConflictException('doctor is already booked at this time');
    const appt = await this.prisma.appointment.create({
      data: { tenantId, branchId: input.branchId, doctorId: input.doctorId, serviceId: input.serviceId, patientId: input.patientId, startsAt: start, endsAt: end, sourceChannel: (input.sourceChannel as never) ?? 'WEBSITE', kind: (input.kind as never) ?? 'IN_PERSON', meetingLink: input.meetingLink ?? null },
    });
    await this.history(tenantId, appt.id, null, 'PENDING', 'system', 'created');
    return { ...appt, depositDueSar: depositDue(service, service.priceSar) };
  }

  private history(tenantId: string, appointmentId: string, fromStatus: string | null, toStatus: string, actor: string, reason?: string) {
    return this.prisma.appointmentHistory.create({ data: { tenantId, appointmentId, fromStatus: fromStatus as never, toStatus: toStatus as never, actor, reason } });
  }

  private async transition(tenantId: string, id: string, to: never, actor: string, reason?: string, extra: Record<string, unknown> = {}) {
    const appt = await this.mustOwn(tenantId, id);
    if (!canTransition(appt.status as string, to as string)) {
      throw new UnprocessableEntityException(`cannot move appointment from ${appt.status} to ${to}`);
    }
    // Slice 4b (Telehealth): informed consent must be recorded BEFORE a
    // virtual encounter starts — check-in without consent is rejected (422).
    if ((to as string) === 'CHECKED_IN' && (appt as any).kind === 'TELEHEALTH' && !(appt as any).telehealthConsentAt) {
      throw new UnprocessableEntityException('telehealth check-in requires informed consent first (telehealth-consent endpoint)');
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

  // ---- Slice 4a: services (deposit rules) + recurring series ----
  listServices(tenantId: string, branchId?: string) {
    return this.prisma.service.findMany({ where: { ...tenantScope(tenantId, branchId) }, orderBy: { name: 'asc' } });
  }

  // Polish slice: one tenant-scoped directory for the dashboard dropdowns
  // (booking form, billing form, finance branch filter, day view). No raw
  // ids typed by hand anywhere in the UI. Only id + display fields — no
  // patient health data, no user data.
  async directory(tenantId: string) {
    const [doctors, services, patients, branches] = await Promise.all([
      this.prisma.doctor.findMany({ where: { tenantId }, select: { id: true, name: true, specialty: true, branchId: true }, orderBy: { name: 'asc' } }),
      this.prisma.service.findMany({ where: { tenantId }, select: { id: true, name: true, priceSar: true, durationMin: true, doctorId: true, branchId: true }, orderBy: { name: 'asc' } }),
      this.prisma.patient.findMany({ where: { tenantId }, select: { id: true, name: true, phone: true, city: true }, orderBy: { name: 'asc' } }),
      this.prisma.branch.findMany({ where: { tenantId }, select: { id: true, name: true, city: true }, orderBy: { name: 'asc' } }),
    ]);
    return { doctors, services, patients, branches };
  }

  async updateServiceDeposit(tenantId: string, serviceId: string, input: { depositRequired: boolean; depositAmountSar?: number | null; depositPct?: number | null; cancellationPolicy?: string | null }, role: string) {
    if (!['OWNER', 'ADMIN', 'MANAGER'].includes(role)) throw new ForbiddenException('only owner/admin/manager can set deposit rules');
    const service = await this.prisma.service.findFirst({ where: { id: serviceId, tenantId } });
    if (!service) throw new NotFoundException('service not found in this tenant');
    // Validate through the same helper the booking response uses.
    depositDue({ depositRequired: input.depositRequired, depositAmountSar: input.depositAmountSar, depositPct: input.depositPct }, service.priceSar);
    return this.prisma.service.update({
      where: { id: serviceId },
      data: { depositRequired: input.depositRequired, depositAmountSar: input.depositAmountSar ?? null, depositPct: input.depositPct ?? null, cancellationPolicy: input.cancellationPolicy ?? null },
    });
  }

  async createSeries(tenantId: string, input: { branchId: string; patientId: string; doctorId: string; serviceId: string; frequency: SeriesFrequencyLike; occurrences: number; startDate: string }, actor: string) {
    if (input.occurrences < 1 || input.occurrences > 52) throw new BadRequestException('occurrences must be 1-52');
    const service = await this.prisma.service.findFirst({ where: { id: input.serviceId, tenantId } });
    if (!service) throw new NotFoundException('service not found in this tenant');
    const doctor = await this.prisma.doctor.findFirst({ where: { id: input.doctorId, tenantId, branchId: input.branchId } });
    if (!doctor) throw new NotFoundException('doctor not found in this tenant/branch');
    const patient = await this.prisma.patient.findFirst({ where: { id: input.patientId, tenantId } });
    if (!patient) throw new NotFoundException('patient not found in this tenant');
    const dates = seriesDates(new Date(input.startDate), input.frequency, input.occurrences);
    const busy = await this.prisma.appointment.findMany({ where: { tenantId, doctorId: input.doctorId, status: { in: [...ACTIVE] } } });
    const slots = dates.map((start) => ({ start, end: new Date(start.getTime() + service.durationMin * 60000) }));
    for (const slot of slots) {
      if (hasConflict(busy, slot.start, slot.end)) {
        throw new ConflictException(`doctor is already booked at ${slot.start.toISOString()} — series not created`);
      }
    }
    // All occurrences are free: create the series + N appointments atomically.
    const created = await this.prisma.$transaction(async (tx) => {
      const series = await tx.appointmentSeries.create({
        data: { tenantId, branchId: input.branchId, patientId: input.patientId, doctorId: input.doctorId, serviceId: input.serviceId, frequency: input.frequency as never, occurrences: input.occurrences, startDate: dates[0] },
      });
      const appointments = [];
      for (let i = 0; i < slots.length; i++) {
        const appt = await tx.appointment.create({
          data: { tenantId, branchId: input.branchId, doctorId: input.doctorId, serviceId: input.serviceId, patientId: input.patientId, startsAt: slots[i].start, endsAt: slots[i].end, sourceChannel: 'WEBSITE', seriesId: series.id, seriesOccurrence: i + 1 },
        });
        await tx.appointmentHistory.create({ data: { tenantId, appointmentId: appt.id, fromStatus: null, toStatus: 'PENDING', actor, reason: `series ${series.id} occurrence ${i + 1}` } });
        appointments.push(appt);
      }
      return { ...series, appointments };
    });
    return created;
  }

  async getSeries(tenantId: string, id: string) {
    const series = await this.prisma.appointmentSeries.findFirst({ where: { id, tenantId }, include: { appointments: { orderBy: { startsAt: 'asc' } } } });
    if (!series) throw new NotFoundException('series not found in this tenant');
    return series;
  }

  async cancelSeries(tenantId: string, id: string, actor: string) {
    const series = await this.getSeries(tenantId, id);
    // Cancel only remaining live occurrences; past ones stay as they are.
    for (const appt of series.appointments) {
      if (['PENDING', 'DOCTOR_ACCEPTED'].includes(appt.status as string)) {
        await this.transition(tenantId, appt.id, 'CANCELLED' as never, actor, `series ${id} cancelled`);
      }
    }
    return this.prisma.appointmentSeries.update({ where: { id }, data: { status: 'CANCELLED' } });
  }

  // ---- Slice 4b: telehealth informed consent ----
  async setTelehealthConsent(tenantId: string, id: string, actor: string) {
    const appt = await this.mustOwn(tenantId, id);
    if ((appt as any).kind !== 'TELEHEALTH') throw new UnprocessableEntityException('only telehealth appointments need informed consent');
    const updated = await this.prisma.appointment.update({ where: { id }, data: { telehealthConsentAt: new Date() } });
    await this.history(tenantId, id, appt.status as never, appt.status as never, actor, 'telehealth consent recorded');
    return updated;
  }
}
