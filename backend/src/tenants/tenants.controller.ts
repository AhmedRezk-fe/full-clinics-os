import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { TenantGuard } from '../common/tenant.guard';
import { TenantsService } from './tenants.service';

@Controller('tenants')
export class TenantsController {
  constructor(private tenants: TenantsService) {}

  @UseGuards(TenantGuard)
  @Get('me')
  me() {
    return { ok: true };
  }

  // Dashboard branch list (Slice 5): id + name + city for the branch
  // dropdowns. Tenant-scoped — a tenant sees only its own branches.
  @UseGuards(TenantGuard)
  @Get('branches')
  branches(@Req() req: any) {
    return this.tenants.branches(req.tenantId);
  }
}
