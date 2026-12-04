import { Controller, Get, UseGuards } from '@nestjs/common';
import { TenantGuard } from '../common/tenant.guard';

@Controller('tenants')
export class TenantsController {
  @UseGuards(TenantGuard)
  @Get('me')
  me() {
    return { ok: true };
  }
}
