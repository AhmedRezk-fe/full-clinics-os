import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { QaService } from './qa.service';
import { criterionDto, evaluationCreateDto, evaluationUpdateDto, flagDto, flagStatusDto, formDto, samplingDto } from './dto/qa.dto';
import { TenantGuard } from '../../common/tenant.guard';

// QA — HTTP only: parse + delegate, no business logic here.
// TenantGuard on all routes. Scores are suggestions a human confirms.
@Controller('qa')
@UseGuards(TenantGuard)
export class QaController {
  constructor(private qa: QaService) {}
  private actor(req: any) { return req.user?.email ?? 'staff'; }
  private role(req: any) { return req.user?.role ?? 'VIEWER'; }

  @Get('forms') forms(@Req() req: any) {
    return this.qa.listForms(req.tenantId);
  }
  @Get('forms/default') defaultForm(@Req() req: any) {
    return this.qa.getOrCreateDefaultForm(req.tenantId);
  }
  @Post('forms') createForm(@Req() req: any, @Body() body: unknown) {
    return this.qa.createForm(req.tenantId, formDto.parse(body), this.role(req));
  }
  @Post('forms/:id/criteria') addCriterion(@Req() req: any, @Param('id') id: string, @Body() body: unknown) {
    return this.qa.addCriterion(req.tenantId, id, criterionDto.parse(body), this.role(req));
  }

  @Post('evaluations') createEvaluation(@Req() req: any, @Body() body: unknown) {
    return this.qa.createEvaluation(req.tenantId, evaluationCreateDto.parse(body), this.actor(req), this.role(req));
  }
  @Get('evaluations') evaluations(@Req() req: any, @Query('branchId') branchId?: string, @Query('status') status?: string) {
    return this.qa.listEvaluations(req.tenantId, branchId, status);
  }
  @Get('evaluations/:id') evaluation(@Req() req: any, @Param('id') id: string) {
    return this.qa.getEvaluation(req.tenantId, id);
  }
  @Patch('evaluations/:id') updateEvaluation(@Req() req: any, @Param('id') id: string, @Body() body: unknown) {
    return this.qa.updateEvaluation(req.tenantId, id, evaluationUpdateDto.parse(body), this.actor(req), this.role(req));
  }

  @Get('suggest/:conversationId') suggest(@Req() req: any, @Param('conversationId') conversationId: string) {
    return this.qa.suggest(req.tenantId, conversationId);
  }

  @Get('review-inbox') reviewInbox(@Req() req: any, @Query('branchId') branchId?: string) {
    return this.qa.reviewInbox(req.tenantId, branchId);
  }
  @Get('sampling') sampling(@Req() req: any) {
    return this.qa.getSampling(req.tenantId);
  }
  @Patch('sampling') setSampling(@Req() req: any, @Body() body: unknown) {
    return this.qa.setSampling(req.tenantId, samplingDto.parse(body), this.role(req));
  }

  @Get('dashboard') dashboard(@Req() req: any, @Query('branchId') branchId?: string, @Query('from') from?: string, @Query('to') to?: string) {
    return this.qa.dashboard(req.tenantId, branchId, from, to);
  }

  @Post('flags') createFlag(@Req() req: any, @Body() body: unknown) {
    return this.qa.createFlag(req.tenantId, flagDto.parse(body), this.role(req));
  }
  @Get('flags') flags(@Req() req: any, @Query('branchId') branchId?: string, @Query('status') status?: string) {
    return this.qa.listFlags(req.tenantId, branchId, status);
  }
  @Patch('flags/:id') setFlag(@Req() req: any, @Param('id') id: string, @Body() body: unknown) {
    return this.qa.setFlagStatus(req.tenantId, id, flagStatusDto.parse(body).status, this.role(req));
  }
}
