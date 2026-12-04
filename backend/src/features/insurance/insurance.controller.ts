import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { InsuranceService } from './insurance.service';
import { claimAdjudicateDto, claimCreateDto, coverageDto, eligibilityConfirmDto, eligibilityCreateDto, priorAuthDecideDto, priorAuthDto } from './dto/insurance.dto';
import { TenantGuard } from '../../common/tenant.guard';

// Insurance (nphies) — HTTP only: parse + delegate, no business logic.
// TenantGuard on all routes. Live provider is STUBBED (see service) —
// no live nphies response is ever fabricated.
@Controller('insurance')
@UseGuards(TenantGuard)
export class InsuranceController {
  constructor(private insurance: InsuranceService) {}
  private actor(req: any) { return req.user?.email ?? 'staff'; }
  private role(req: any) { return req.user?.role ?? 'VIEWER'; }

  @Post('coverages') createCoverage(@Req() req: any, @Body() body: unknown) {
    return this.insurance.createCoverage(req.tenantId, coverageDto.parse(body), this.role(req));
  }
  @Get('coverages') coverages(@Req() req: any, @Query('patientId') patientId?: string, @Query('branchId') branchId?: string) {
    return this.insurance.listCoverages(req.tenantId, patientId, branchId);
  }

  @Post('eligibility') createEligibility(@Req() req: any, @Body() body: unknown) {
    return this.insurance.createEligibility(req.tenantId, eligibilityCreateDto.parse(body), this.actor(req), this.role(req));
  }
  @Get('eligibility') eligibility(@Req() req: any, @Query('patientId') patientId?: string, @Query('branchId') branchId?: string, @Query('status') status?: string) {
    return this.insurance.listEligibility(req.tenantId, patientId, branchId, status);
  }
  @Patch('eligibility/:id/confirm') confirmEligibility(@Req() req: any, @Param('id') id: string, @Body() body: unknown) {
    return this.insurance.confirmEligibility(req.tenantId, id, eligibilityConfirmDto.parse(body), this.actor(req), this.role(req));
  }

  @Post('prior-auths') createPriorAuth(@Req() req: any, @Body() body: unknown) {
    return this.insurance.createPriorAuth(req.tenantId, priorAuthDto.parse(body), this.role(req));
  }
  @Get('prior-auths') priorAuths(@Req() req: any, @Query('patientId') patientId?: string, @Query('branchId') branchId?: string, @Query('status') status?: string) {
    return this.insurance.listPriorAuths(req.tenantId, patientId, branchId, status);
  }
  @Patch('prior-auths/:id/request') requestPriorAuth(@Req() req: any, @Param('id') id: string) {
    return this.insurance.requestPriorAuth(req.tenantId, id, this.role(req));
  }
  @Patch('prior-auths/:id/decide') decidePriorAuth(@Req() req: any, @Param('id') id: string, @Body() body: unknown) {
    return this.insurance.decidePriorAuth(req.tenantId, id, priorAuthDecideDto.parse(body), this.role(req));
  }

  @Post('claims') createClaim(@Req() req: any, @Body() body: unknown) {
    return this.insurance.createClaim(req.tenantId, claimCreateDto.parse(body), this.role(req));
  }
  @Get('claims') claims(@Req() req: any, @Query('branchId') branchId?: string, @Query('status') status?: string, @Query('patientId') patientId?: string) {
    return this.insurance.listClaims(req.tenantId, branchId, status, patientId);
  }
  @Get('claims/:id') claim(@Req() req: any, @Param('id') id: string) {
    return this.insurance.getClaim(req.tenantId, id);
  }
  @Patch('claims/:id/ready') readyClaim(@Req() req: any, @Param('id') id: string) {
    return this.insurance.markClaimReady(req.tenantId, id, this.role(req));
  }
  @Patch('claims/:id/submit') submitClaim(@Req() req: any, @Param('id') id: string) {
    return this.insurance.submitClaim(req.tenantId, id, this.role(req));
  }
  @Patch('claims/:id/adjudicate') adjudicateClaim(@Req() req: any, @Param('id') id: string, @Body() body: unknown) {
    return this.insurance.adjudicateClaim(req.tenantId, id, claimAdjudicateDto.parse(body), this.role(req));
  }

  @Get('dashboard') dashboard(@Req() req: any, @Query('branchId') branchId?: string) {
    return this.insurance.dashboard(req.tenantId, branchId);
  }
}
