import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { tenantScope } from '../booking/booking.service';

const AI_MODES = ['AI_ACTIVE', 'AI_SUGGEST_ONLY', 'HUMAN_TAKEOVER', 'AI_PAUSED'] as const;

// Inbox: one workspace for WhatsApp (first), website chat, and stubs for
// Instagram / Messenger / Telegram. AI answers first; handover carries
// full context (Wittify Fusion CX pattern, built per OUR plan).
@Injectable()
export class InboxService {
  constructor(private prisma: PrismaService) {}

  listConversations(tenantId: string, branchId?: string) {
    return this.prisma.conversation.findMany({
      where: { ...tenantScope(tenantId, branchId) },
      include: { patient: true, messages: { orderBy: { createdAt: 'desc' }, take: 1 } },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async getMessages(tenantId: string, conversationId: string) {
    const conv = await this.prisma.conversation.findFirst({ where: { id: conversationId, tenantId } });
    if (!conv) throw new NotFoundException('conversation not found in this tenant');
    return this.prisma.message.findMany({ where: { conversationId, tenantId }, orderBy: { createdAt: 'asc' } });
  }

  async openConversation(tenantId: string, input: { branchId: string; channel: string; patientId?: string }) {
    return this.prisma.conversation.create({ data: { tenantId, branchId: input.branchId, channel: input.channel as never, patientId: input.patientId } });
  }

  async sendMessage(tenantId: string, conversationId: string, input: { sender: string; senderName?: string; body: string; cardType?: string; cardData?: unknown }) {
    const conv = await this.prisma.conversation.findFirst({ where: { id: conversationId, tenantId } });
    if (!conv) throw new NotFoundException('conversation not found in this tenant');
    if (conv.aiMode === 'AI_PAUSED' && input.sender === 'AI') throw new ConflictException('AI is paused on this conversation');
    const msg = await this.prisma.message.create({ data: { tenantId, conversationId, sender: input.sender as never, senderName: input.senderName, body: input.body, cardType: input.cardType, cardData: input.cardData as never } });
    await this.prisma.conversation.update({ where: { id: conversationId }, data: { lastMessageAt: new Date() } });
    return msg;
  }

  async setAiMode(tenantId: string, conversationId: string, aiMode: string) {
    if (!(AI_MODES as readonly string[]).includes(aiMode)) throw new ConflictException('unknown AI mode');
    const conv = await this.prisma.conversation.findFirst({ where: { id: conversationId, tenantId } });
    if (!conv) throw new NotFoundException('conversation not found in this tenant');
    return this.prisma.conversation.update({ where: { id: conversationId }, data: { aiMode: aiMode as never } });
  }

  async assign(tenantId: string, conversationId: string, userId: string) {
    const conv = await this.prisma.conversation.findFirst({ where: { id: conversationId, tenantId } });
    if (!conv) throw new NotFoundException('conversation not found in this tenant');
    return this.prisma.conversation.update({ where: { id: conversationId }, data: { assignedToUserId: userId } });
  }
}
