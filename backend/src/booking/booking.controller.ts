import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { BookingService } from './booking.service';
import { TenantGuard } from '../common/tenant.guard';

const createDto = z.object({
  branchId: z.string(), doctorId: z.string(), serviceId: z.string(),
  patientId: z.string(), startsAt: z.string().datetime(),
  sourceChannel: z.enum(['WHATSAPP', 'WEBSITE', 'INSTAGRAM', 'MESSENGER', 'TELEGRAM']).optional(),
  kind: z.enum(['IN_PERSON', 'TELEHEALTH']).optional(),
  meetingLink: z.string().url().max(500).optional(),
});
const reasonDto = z.object({ reason: z.string().max(300) });
const rescheduleDto = z.object({ startsAt: z.string().datetime(), reason: z.string().max(300) });
const cancelDto = z.object({ cancelledBy: z.enum(['PATIENT', 'DOCTOR', 'CLINIC', 'SYSTEM']), reason: z.string().max(300) });
const depositDto = z.object({ depositRequired: z.boolean(), depositAmountSar: z.number().int().min(0).nullable().optional(), depositPct: z.number().int().min(0).max(100).nullable().optional(), cancellationPolicy: z.string().max(500).nullable().optional() });
const seriesDto = z.object({ branchId: z.string(), patientId: z.string(), doctorId: z.string(), serviceId: z.string(), frequency: z.enum(['WEEKLY', 'TWICE_WEEKLY', 'MONTHLY']), occurrences: z.number().int().min(1).max(52), startDate: z.string().datetime() });

@Controller('bookings')
@UseGuards(TenantGuard)
export class BookingController {
  constructor(private bookings: BookingService) {}
  private actor(req: any) { return req.user?.email ?? 'staff'; }

  @Get() list(@Req() req: any, @Query('branchId') branchId?: string, @Query('doctorId') doctorId?: string) {
    return this.bookings.list(req.tenantId, branchId, doctorId);
  }
  @Get('availability') availability(@Req() req: any, @Query('doctorId') doctorId: string, @Query('date') date: string, @Query('durationMin') durationMin = '30') {
    return this.bookings.availability(req.tenantId, doctorId, date, Number(durationMin));
  }
  @Post() create(@Req() req: any, @Body() body: unknown) { return this.bookings.create(req.tenantId, createDto.parse(body)); }
  @Post(':id/accept') accept(@Req() req: any, @Param('id') id: string) { return this.bookings.accept(id, req.tenantId, this.actor(req)); }
  @Post(':id/reject') reject(@Req() req: any, @Param('id') id: string, @Body() b: unknown) { return this.bookings.reject(id, req.tenantId, this.actor(req), reasonDto.parse(b).reason); }
  @Post(':id/cancel') cancel(@Req() req: any, @Param('id') id: string, @Body() b: unknown) { const d = cancelDto.parse(b); return this.bookings.cancel(id, req.tenantId, this.actor(req), d.cancelledBy, d.reason); }
  @Post(':id/reschedule') reschedule(@Req() req: any, @Param('id') id: string, @Body() b: unknown) { const d = rescheduleDto.parse(b); return this.bookings.reschedule(id, req.tenantId, this.actor(req), d.startsAt, d.reason); }
  @Post(':id/check-in') checkIn(@Req() req: any, @Param('id') id: string) { return this.bookings.checkIn(id, req.tenantId, this.actor(req)); }
  // Slice 4b: record telehealth informed consent (before check-in).
  @Patch(':id/telehealth-consent') telehealthConsent(@Req() req: any, @Param('id') id: string) {
    return this.bookings.setTelehealthConsent(req.tenantId, id, this.actor(req));
  }
  @Post(':id/complete') complete(@Req() req: any, @Param('id') id: string) { return this.bookings.complete(id, req.tenantId, this.actor(req)); }
  @Post(':id/no-show') noShow(@Req() req: any, @Param('id') id: string) { return this.bookings.noShow(id, req.tenantId, this.actor(req)); }
  // ---- Slice 4a: per-service deposits + recurring series ----
  @Get('services') services(@Req() req: any, @Query('branchId') branchId?: string) {
    return this.bookings.listServices(req.tenantId, branchId);
  }
  // Polish slice: dropdown directory (doctors/services/patients/branches).
  @Get('directory') directory(@Req() req: any) {
    return this.bookings.directory(req.tenantId);
  }
  @Patch('services/:id') updateServiceDeposit(@Req() req: any, @Param('id') id: string, @Body() b: unknown) {
    return this.bookings.updateServiceDeposit(req.tenantId, id, depositDto.parse(b), req.user?.role ?? 'VIEWER');
  }
  @Post('series') createSeries(@Req() req: any, @Body() b: unknown) {
    return this.bookings.createSeries(req.tenantId, seriesDto.parse(b), this.actor(req));
  }
  @Get('series/:id') getSeries(@Req() req: any, @Param('id') id: string) {
    return this.bookings.getSeries(req.tenantId, id);
  }
  @Post('series/:id/cancel') cancelSeries(@Req() req: any, @Param('id') id: string) {
    return this.bookings.cancelSeries(req.tenantId, id, this.actor(req));
  }
  @Post('waitlist') waitlist(@Req() req: any, @Body() b: unknown) {
    const d = z.object({ branchId: z.string(), patientId: z.string(), doctorId: z.string().optional(), serviceId: z.string().optional(), preferredDate: z.string().optional() }).parse(b);
    return this.bookings.joinWaitlist(req.tenantId, d);
  }
}
