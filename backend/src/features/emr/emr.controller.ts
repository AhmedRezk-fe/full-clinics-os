import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { EmrService } from './emr.service';
import { allergyDto, attachmentDto, growthDto, medicationDto, planDto, planProgressDto, prescriptionDto, templateDto, visitDto, visitUpdateDto } from './dto/emr.dto';
import { TenantGuard } from '../../common/tenant.guard';

// EMR — HTTP only: parse + delegate, no business logic here.
// Patient files are doctor-only (service enforces roles). TenantGuard on
// all routes; every query is tenant-scoped server-side.
@Controller('emr')
@UseGuards(TenantGuard)
export class EmrController {
  constructor(private emr: EmrService) {}
  private actor(req: any) { return req.user?.email ?? 'staff'; }
  private auth(req: any) { return { userId: req.user?.userId ?? '', email: req.user?.email ?? '', role: req.user?.role ?? 'VIEWER' }; }
  private role(req: any) { return req.user?.role ?? 'VIEWER'; }

  @Post('visits') createVisit(@Req() req: any, @Body() body: unknown) {
    return this.emr.createVisit(req.tenantId, visitDto.parse(body), this.actor(req), this.role(req));
  }
  @Get('visits/:id') getVisit(@Req() req: any, @Param('id') id: string) {
    return this.emr.getVisit(req.tenantId, id, this.role(req));
  }
  @Patch('visits/:id') updateVisit(@Req() req: any, @Param('id') id: string, @Body() body: unknown) {
    return this.emr.updateVisit(req.tenantId, id, visitUpdateDto.parse(body), this.actor(req), this.role(req));
  }
  @Post('visits/:id/sign') signVisit(@Req() req: any, @Param('id') id: string) {
    return this.emr.signVisit(req.tenantId, id, this.actor(req), this.role(req));
  }
  // Polish slice: patients list for the dashboard Patients page.
  @Get('patients') listPatients(@Req() req: any) {
    return this.emr.listPatients(req.tenantId, this.role(req));
  }
  @Get('patients/:id/file') getFile(@Req() req: any, @Param('id') id: string) {
    return this.emr.getPatientFile(req.tenantId, id, this.actor(req), this.role(req));
  }
  @Get('patients/:id/allergies') listAllergies(@Req() req: any, @Param('id') id: string) {
    return this.emr.listAllergies(req.tenantId, id, this.role(req));
  }
  @Post('patients/:id/allergies') addAllergy(@Req() req: any, @Param('id') id: string, @Body() body: unknown) {
    const d = allergyDto.parse(body);
    return this.emr.addAllergy(req.tenantId, { ...d, patientId: id }, this.actor(req), this.role(req));
  }
  @Get('patients/:id/medications') listMedications(@Req() req: any, @Param('id') id: string) {
    return this.emr.listMedications(req.tenantId, id, this.role(req));
  }
  @Post('patients/:id/medications') addMedication(@Req() req: any, @Param('id') id: string, @Body() body: unknown) {
    const d = medicationDto.parse(body);
    return this.emr.addMedication(req.tenantId, { ...d, patientId: id }, this.actor(req), this.role(req));
  }
  @Post('patients/:id/attachments') addAttachment(@Req() req: any, @Param('id') id: string, @Body() body: unknown) {
    const d = attachmentDto.parse(body);
    return this.emr.addAttachment(req.tenantId, { ...d, patientId: id }, this.actor(req), this.role(req));
  }
  @Post('prescriptions') createPrescription(@Req() req: any, @Body() body: unknown) {
    return this.emr.createPrescription(req.tenantId, prescriptionDto.parse(body), this.actor(req), this.role(req));
  }
  @Get('prescriptions/:id') getPrescription(@Req() req: any, @Param('id') id: string) {
    return this.emr.getPrescription(req.tenantId, id, this.role(req));
  }
  @Get('day-view') dayView(@Req() req: any, @Query('doctorId') doctorId: string, @Query('date') date: string) {
    return this.emr.dayView(req.tenantId, this.auth(req), doctorId, date);
  }
  // ---- Slice 4b: specialty templates / treatment plans / growth ----
  @Get('templates') listTemplates(@Req() req: any, @Query('specialty') specialty?: string) {
    return this.emr.listTemplates(req.tenantId, specialty, this.role(req));
  }
  @Post('templates') createTemplate(@Req() req: any, @Body() body: unknown) {
    return this.emr.createTemplate(req.tenantId, templateDto.parse(body), this.actor(req), this.role(req));
  }
  @Post('plans') createPlan(@Req() req: any, @Body() body: unknown) {
    return this.emr.createPlan(req.tenantId, planDto.parse(body), this.actor(req), this.role(req));
  }
  @Get('patients/:id/plans') listPlans(@Req() req: any, @Param('id') id: string) {
    return this.emr.listPlans(req.tenantId, id, this.role(req));
  }
  @Patch('plans/:id/progress') updatePlanProgress(@Req() req: any, @Param('id') id: string, @Body() body: unknown) {
    return this.emr.updatePlanProgress(req.tenantId, id, planProgressDto.parse(body).increment ?? 1, this.actor(req), this.role(req));
  }
  @Post('patients/:id/growth') addGrowth(@Req() req: any, @Param('id') id: string, @Body() body: unknown) {
    return this.emr.addGrowthRecord(req.tenantId, growthDto.parse({ ...(body as Record<string, unknown>), patientId: id }), this.actor(req), this.role(req));
  }
  @Get('patients/:id/growth') listGrowth(@Req() req: any, @Param('id') id: string) {
    return this.emr.listGrowth(req.tenantId, id, this.role(req));
  }
  @Get('audit') listAudit(@Req() req: any, @Query('patientId') patientId?: string) {
    return this.emr.listAudit(req.tenantId, patientId, this.role(req));
  }
}
