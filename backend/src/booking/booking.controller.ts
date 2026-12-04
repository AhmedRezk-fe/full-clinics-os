import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { BookingService } from './booking.service';
import { TenantGuard } from '../common/tenant.guard';

const createDto = z.object({
  branchId: z.string(), doctorId: z.string(), serviceId: z.string(),
  patientId: z.string(), startsAt: z.string().datetime(),
  sourceChannel: z.enum(['WHATSAPP', 'WEBSITE', 'INSTAGRAM', 'MESSENGER', 'TELEGRAM']).optional(),
});
const reasonDto = z.object({ reason: z.string().max(300) });
const rescheduleDto = z.object({ startsAt: z.string().datetime(), reason: z.string().max(300) });
const cancelDto = z.object({ cancelledBy: z.enum(['PATIENT', 'DOCTOR', 'CLINIC', 'SYSTEM']), reason: z.string().max(300) });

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
  @Post(':id/complete') complete(@Req() req: any, @Param('id') id: string) { return this.bookings.complete(id, req.tenantId, this.actor(req)); }
  @Post(':id/no-show') noShow(@Req() req: any, @Param('id') id: string) { return this.bookings.noShow(id, req.tenantId, this.actor(req)); }
  @Post('waitlist') waitlist(@Req() req: any, @Body() b: unknown) {
    const d = z.object({ branchId: z.string(), patientId: z.string(), doctorId: z.string().optional(), serviceId: z.string().optional(), preferredDate: z.string().optional() }).parse(b);
    return this.bookings.joinWaitlist(req.tenantId, d);
  }
}
