import { Body, Controller, Get, NotFoundException, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { WebsiteService, type PublicTenant } from './website.service';
import { brandingDto, createPageDto, publicBookingDto, updatePageDto } from './dto/website.dto';
import { TenantGuard } from '../../common/tenant.guard';

// Public clinic site — NO auth. Tenant is resolved from the URL slug /
// custom domain server-side; the client never sends a tenant_id.
// HTTP only: parse + delegate, no business logic here.
@Controller('public')
export class PublicWebsiteController {
  constructor(private website: WebsiteService) {}

  private async tenantOr404(identifier: string): Promise<PublicTenant> {
    const t = await this.website.resolveTenant(identifier);
    if (!t) throw new NotFoundException('clinic not found');
    return t;
  }

  @Get(':identifier') site(@Param('identifier') identifier: string) {
    return this.tenantOr404(identifier);
  }
  @Get(':identifier/doctors') async doctors(@Param('identifier') identifier: string) {
    const t = await this.tenantOr404(identifier);
    return this.website.publicDoctors(t.id);
  }
  @Get(':identifier/doctors/:id') async doctor(@Param('identifier') identifier: string, @Param('id') id: string) {
    const t = await this.tenantOr404(identifier);
    return this.website.publicDoctor(t.id, id);
  }
  @Get(':identifier/services') async services(@Param('identifier') identifier: string) {
    const t = await this.tenantOr404(identifier);
    return this.website.publicServices(t.id);
  }
  @Get(':identifier/services/:id') async service(@Param('identifier') identifier: string, @Param('id') id: string) {
    const t = await this.tenantOr404(identifier);
    return this.website.publicService(t.id, id);
  }
  @Get(':identifier/branches') async branches(@Param('identifier') identifier: string) {
    const t = await this.tenantOr404(identifier);
    return this.website.publicBranches(t.id);
  }
  @Get(':identifier/branches/:id') async branch(@Param('identifier') identifier: string, @Param('id') id: string) {
    const t = await this.tenantOr404(identifier);
    return this.website.publicBranch(t.id, id);
  }
  @Get(':identifier/pages/:slug') async page(@Param('identifier') identifier: string, @Param('slug') slug: string) {
    const t = await this.tenantOr404(identifier);
    return this.website.publicPage(t.id, slug);
  }
  @Post(':identifier/bookings') requestBooking(@Param('identifier') identifier: string, @Body() body: unknown) {
    return this.website.requestBooking(identifier, publicBookingDto.parse(body));
  }
}

// Dashboard: manage the clinic website (pages + branding). TenantGuard.
@Controller('website')
@UseGuards(TenantGuard)
export class WebsiteController {
  constructor(private website: WebsiteService) {}

  @Get('pages') listPages(@Req() req: any) {
    return this.website.listPages(req.tenantId);
  }
  @Post('pages') createPage(@Req() req: any, @Body() body: unknown) {
    return this.website.createPage(req.tenantId, createPageDto.parse(body));
  }
  @Patch('pages/:id') updatePage(@Req() req: any, @Param('id') id: string, @Body() body: unknown) {
    return this.website.updatePage(req.tenantId, id, updatePageDto.parse(body));
  }
  @Get('branding') branding(@Req() req: any) {
    return this.website.branding(req.tenantId);
  }
  @Patch('branding') updateBranding(@Req() req: any, @Body() body: unknown) {
    return this.website.updateBranding(req.tenantId, brandingDto.parse(body));
  }
}
