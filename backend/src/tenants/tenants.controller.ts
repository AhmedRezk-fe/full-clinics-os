import { Controller, Get, NotFoundException, Param, Req, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TenantGuard } from '../common/tenant.guard';
import { TenantsService } from './tenants.service';

@Controller('tenants')
export class TenantsController {
  constructor(private readonly prisma: PrismaService, private tenants: TenantsService) {}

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

  // Public (no auth): login resolves a clinic slug to its tenant id.
  // Returns only public identity fields — never settings, users, or data.
  @Get('public/by-slug/:slug')
  async bySlug(@Param('slug') slug: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { slug }, select: { id: true, name: true, slug: true } });
    if (!tenant) throw new NotFoundException('clinic not found');
    return tenant;
  }
}
