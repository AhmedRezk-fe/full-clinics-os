import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { GoogleService } from './google.service';
import { connectDto, registerConnectionDto, reviewDto, reviewReplyDto, syncRunDto, updateConnectionDto } from './dto/google.dto';
import { TenantGuard } from '../../common/tenant.guard';

// Google (Business Profile + Reserve readiness) — HTTP only.
// TenantGuard on all routes. No live Google API call is made here.
@Controller('google')
@UseGuards(TenantGuard)
export class GoogleController {
  constructor(private google: GoogleService) {}
  private role(req: any) { return req.user?.role ?? 'VIEWER'; }

  @Post('connect') connect(@Req() req: any, @Body() body: unknown) {
    const input = connectDto.parse(body);
    return this.google.connectStatus(req.tenantId, input.branchId);
  }

  @Post('connections') register(@Req() req: any, @Body() body: unknown) {
    return this.google.registerConnection(req.tenantId, registerConnectionDto.parse(body), this.role(req));
  }
  @Get('connections') connections(@Req() req: any) {
    return this.google.listConnections(req.tenantId);
  }
  @Patch('connections/:id') update(@Req() req: any, @Param('id') id: string, @Body() body: unknown) {
    return this.google.updateConnection(req.tenantId, id, updateConnectionDto.parse(body), this.role(req));
  }

  @Post('sync-runs') sync(@Req() req: any, @Body() body: unknown) {
    return this.google.runSync(req.tenantId, syncRunDto.parse(body), this.role(req));
  }
  @Get('sync-runs') syncRuns(@Req() req: any, @Query('branchId') branchId?: string) {
    return this.google.listSyncRuns(req.tenantId, branchId);
  }

  @Post('reviews') addReview(@Req() req: any, @Body() body: unknown) {
    return this.google.addReview(req.tenantId, reviewDto.parse(body), this.role(req));
  }
  @Get('reviews') reviews(@Req() req: any, @Query('branchId') branchId?: string) {
    return this.google.listReviews(req.tenantId, branchId);
  }
  @Patch('reviews/:id/reply') reply(@Req() req: any, @Param('id') id: string, @Body() body: unknown) {
    return this.google.draftReply(req.tenantId, id, reviewReplyDto.parse(body), this.role(req));
  }

  @Get('reserve-readiness') readiness(@Req() req: any, @Query('branchId') branchId: string) {
    return this.google.readiness(req.tenantId, branchId);
  }
}
