import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { AiService } from './ai.service';
import { TenantGuard } from '../common/tenant.guard';

const chatDto = z.object({
  message: z.string().min(1).max(4000),
  patientId: z.string().optional(),
  branchId: z.string().optional(),
  channel: z.enum(['WHATSAPP', 'WEBSITE', 'INSTAGRAM', 'MESSENGER', 'TELEGRAM']).optional(),
});

// The ONLY AI entry point the frontend may use. JWT + tenant guard here;
// the service token to the AI service lives server-side only.
@Controller('ai')
@UseGuards(TenantGuard)
export class AiController {
  constructor(private ai: AiService) {}

  @Post('chat')
  chat(@Req() req: any, @Body() body: unknown) {
    return this.ai.chat(req.tenantId, chatDto.parse(body));
  }
}
