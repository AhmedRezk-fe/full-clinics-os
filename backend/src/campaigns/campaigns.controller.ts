import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { CampaignsService } from './campaigns.service';
import { TenantGuard } from '../common/tenant.guard';

const templateDto = z.object({
  name: z.string().min(1), category: z.enum(['MARKETING', 'UTILITY']).optional(),
  language: z.string().optional(), body: z.string().min(1).max(2000),
});
const segmentDto = z.object({
  specialty: z.string().optional(), doctorId: z.string().optional(), serviceId: z.string().optional(),
  city: z.string().optional(), language: z.string().optional(),
  lastVisitFrom: z.string().datetime().optional(), lastVisitTo: z.string().datetime().optional(),
});
const campaignDto = z.object({
  branchId: z.string(), templateId: z.string(), name: z.string().min(1),
  scheduledAt: z.string().datetime().optional(), segment: segmentDto.optional(),
});
const eventDto = z.object({ patientId: z.string(), type: z.enum(['SENT', 'DELIVERED', 'READ', 'REPLIED', 'BOOKED', 'FAILED']) });

@Controller('campaigns')
@UseGuards(TenantGuard)
export class CampaignsController {
  constructor(private campaigns: CampaignsService) {}

  @Post('templates') createTemplate(@Req() req: any, @Body() body: unknown) {
    return this.campaigns.createTemplate(req.tenantId, templateDto.parse(body));
  }
  @Get('templates') listTemplates(@Req() req: any) { return this.campaigns.listTemplates(req.tenantId); }
  @Post('templates/:id/approve') approveTemplate(@Req() req: any, @Param('id') id: string) {
    return this.campaigns.approveTemplate(req.tenantId, id);
  }
  @Post() createCampaign(@Req() req: any, @Body() body: unknown) {
    return this.campaigns.createCampaign(req.tenantId, campaignDto.parse(body));
  }
  @Get() listCampaigns(@Req() req: any, @Query('branchId') branchId?: string) {
    return this.campaigns.listCampaigns(req.tenantId, branchId);
  }
  @Get(':id/estimate') estimate(@Req() req: any, @Param('id') id: string) {
    return this.campaigns.estimateAudience(req.tenantId, id);
  }
  @Post(':id/send') send(@Req() req: any, @Param('id') id: string) {
    return this.campaigns.sendCampaign(req.tenantId, id);
  }
  @Post(':id/events') recordEvent(@Req() req: any, @Param('id') id: string, @Body() body: unknown) {
    const d = eventDto.parse(body);
    return this.campaigns.recordEvent(req.tenantId, id, d.patientId, d.type);
  }
  @Get(':id/funnel') funnel(@Req() req: any, @Param('id') id: string) {
    return this.campaigns.funnel(req.tenantId, id);
  }
}
