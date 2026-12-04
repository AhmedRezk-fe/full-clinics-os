import { Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { RemindersService } from './reminders.service';
import { TenantGuard } from '../common/tenant.guard';

@Controller('reminders')
@UseGuards(TenantGuard)
export class RemindersController {
  constructor(private reminders: RemindersService) {}

  @Post('appointments/:id/schedule') schedule(@Req() req: any, @Param('id') id: string) {
    return this.reminders.scheduleForAppointment(req.tenantId, id);
  }
  @Get('appointments/:id') list(@Req() req: any, @Param('id') id: string) {
    return this.reminders.listForAppointment(req.tenantId, id);
  }
  @Post('appointments/:id/no-show-recovery') recover(@Req() req: any, @Param('id') id: string) {
    return this.reminders.recoverNoShow(req.tenantId, id);
  }
}
