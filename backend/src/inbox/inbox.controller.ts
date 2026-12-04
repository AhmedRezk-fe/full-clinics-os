import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { InboxService } from './inbox.service';
import { TenantGuard } from '../common/tenant.guard';

@Controller('inbox')
@UseGuards(TenantGuard)
export class InboxController {
  constructor(private inbox: InboxService) {}
  @Get('conversations') list(@Req() req: any, @Query('branchId') branchId?: string) { return this.inbox.listConversations(req.tenantId, branchId); }
  @Get('conversations/:id/messages') messages(@Req() req: any, @Param('id') id: string) { return this.inbox.getMessages(req.tenantId, id); }
  @Post('conversations') open(@Req() req: any, @Body() b: unknown) {
    const d = z.object({ branchId: z.string(), channel: z.enum(['WHATSAPP', 'WEBSITE', 'INSTAGRAM', 'MESSENGER', 'TELEGRAM']), patientId: z.string().optional() }).parse(b);
    return this.inbox.openConversation(req.tenantId, d);
  }
  @Post('conversations/:id/messages') send(@Req() req: any, @Param('id') id: string, @Body() b: unknown) {
    const d = z.object({ sender: z.enum(['PATIENT', 'AI', 'STAFF', 'SYSTEM']), senderName: z.string().optional(), body: z.string().min(1).max(4000), cardType: z.enum(['doctor', 'calendar', 'branch', 'payment']).optional(), cardData: z.unknown().optional() }).parse(b);
    return this.inbox.sendMessage(req.tenantId, id, d);
  }
  @Post('conversations/:id/ai-mode') mode(@Req() req: any, @Param('id') id: string, @Body() b: unknown) {
    return this.inbox.setAiMode(req.tenantId, id, z.object({ aiMode: z.string() }).parse(b).aiMode);
  }
  @Post('conversations/:id/assign') assign(@Req() req: any, @Param('id') id: string, @Body() b: unknown) {
    return this.inbox.assign(req.tenantId, id, z.object({ userId: z.string() }).parse(b).userId);
  }
}
