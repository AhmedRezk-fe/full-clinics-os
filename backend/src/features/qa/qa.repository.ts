import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

// QA repository — the ONLY place that talks to Prisma for this feature.
// Every query carries tenantId (+ branchId); the service never touches
// Prisma directly.
@Injectable()
export class QaRepository {
  constructor(private prisma: PrismaService) {}

  // ---- Forms ----
  findForms(tenantId: string) {
    return this.prisma.qaForm.findMany({ where: { tenantId }, include: { criteria: { orderBy: { sortOrder: 'asc' } } }, orderBy: { createdAt: 'desc' } });
  }

  findForm(tenantId: string, id: string) {
    return this.prisma.qaForm.findFirst({ where: { id, tenantId }, include: { criteria: { orderBy: { sortOrder: 'asc' } } } });
  }

  findDefaultForm(tenantId: string) {
    return this.prisma.qaForm.findFirst({ where: { tenantId, isDefault: true }, include: { criteria: { orderBy: { sortOrder: 'asc' } } } });
  }

  createFormWithCriteria(tenantId: string, input: { name: string; description?: string; passMark: number; isDefault?: boolean; criteria: { key: string; label: string; labelEn?: string; kind: 'YES_NO' | 'SCALE_1_5'; weight: number; isCritical: boolean; sortOrder: number }[] }) {
    return this.prisma.qaForm.create({
      data: {
        tenantId, name: input.name, description: input.description, passMark: input.passMark, isDefault: input.isDefault ?? false,
        criteria: { create: input.criteria.map((c) => ({ ...c, kind: c.kind as never })) },
      },
      include: { criteria: { orderBy: { sortOrder: 'asc' } } },
    });
  }

  createCriterion(formId: string, input: { key: string; label: string; labelEn?: string; kind: 'YES_NO' | 'SCALE_1_5'; weight: number; isCritical?: boolean; sortOrder?: number }) {
    return this.prisma.qaCriterion.create({ data: { formId, ...input, kind: input.kind as never, isCritical: input.isCritical ?? false, sortOrder: input.sortOrder ?? 0 } });
  }

  findCriteria(formId: string) {
    return this.prisma.qaCriterion.findMany({ where: { formId }, orderBy: { sortOrder: 'asc' } });
  }

  // ---- Conversations / messages (read-only for QA) ----
  findConversation(tenantId: string, id: string) {
    return this.prisma.conversation.findFirst({ where: { id, tenantId } });
  }

  findUserById(tenantId: string, id: string) {
    return this.prisma.user.findFirst({ where: { id, tenantId }, select: { id: true, email: true } });
  }

  findMessages(tenantId: string, conversationId: string) {
    return this.prisma.message.findMany({ where: { tenantId, conversationId }, orderBy: { createdAt: 'asc' }, select: { sender: true, body: true, cardType: true } });
  }

  // ---- Evaluations ----
  createEvaluation(data: { tenantId: string; branchId: string; conversationId?: string; subjectType: 'CONVERSATION' | 'CALL'; subjectRef?: string; formId: string; evaluatorEmail: string; answers: { criterionId: string; value: number | null; na: boolean }[] }) {
    return this.prisma.qaEvaluation.create({
      data: {
        tenantId: data.tenantId, branchId: data.branchId, conversationId: data.conversationId,
        subjectType: data.subjectType as never, subjectRef: data.subjectRef, formId: data.formId,
        evaluatorEmail: data.evaluatorEmail,
        answers: { create: data.answers.map((a) => ({ criterionId: a.criterionId, value: a.value, na: a.na })) },
      },
      include: { answers: true, form: { include: { criteria: true } } },
    });
  }

  findEvaluations(tenantId: string, branchId?: string, status?: string) {
    return this.prisma.qaEvaluation.findMany({
      where: { tenantId, ...(branchId ? { branchId } : {}), ...(status ? { status: status as never } : {}) },
      include: {
        answers: true, form: { include: { criteria: true } },
        conversation: { select: { channel: true, patient: { select: { name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  findEvaluation(tenantId: string, id: string) {
    return this.prisma.qaEvaluation.findFirst({
      where: { id, tenantId },
      include: {
        answers: true, form: { include: { criteria: true } },
        conversation: { select: { channel: true, patient: { select: { name: true } } } },
      },
    });
  }

  // Display names for the dashboard per-agent breakdown (never raw ids).
  findUsersByIds(tenantId: string, ids: string[]) {
    if (ids.length === 0) return Promise.resolve([]);
    return this.prisma.user.findMany({ where: { tenantId, id: { in: ids } }, select: { id: true, name: true, email: true } });
  }

  updateEvaluation(id: string, data: { status?: 'DRAFT' | 'SUBMITTED' | 'ACKNOWLEDGED' | 'DISPUTED' | 'RESOLVED' | 'VOID'; scorePct?: number; passed?: boolean; autoFailed?: boolean; submittedAt?: Date; notes?: string }) {
    return this.prisma.qaEvaluation.update({ where: { id }, data: { ...data, status: data.status as never } });
  }

  async replaceAnswers(evaluationId: string, answers: { criterionId: string; value?: number | null; na?: boolean; comment?: string }[]) {
    await this.prisma.qaAnswer.deleteMany({ where: { evaluationId } });
    if (answers.length === 0) return;
    await this.prisma.qaAnswer.createMany({ data: answers.map((a) => ({ evaluationId, criterionId: a.criterionId, value: a.value ?? null, na: a.na ?? false, comment: a.comment })) });
  }

  findSubmittedEvaluations(tenantId: string, branchId?: string, from?: Date, to?: Date) {
    return this.prisma.qaEvaluation.findMany({
      where: {
        tenantId, ...(branchId ? { branchId } : {}),
        status: { in: ['SUBMITTED', 'ACKNOWLEDGED', 'DISPUTED', 'RESOLVED'] },
        ...(from || to ? { submittedAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
      },
      include: { conversation: { select: { assignedToUserId: true, channel: true, patient: { select: { name: true } } } } },
      orderBy: { submittedAt: 'desc' },
    });
  }

  findUnreviewedConversations(tenantId: string, branchId?: string, channels?: string[]) {
    return this.prisma.conversation.findMany({
      where: {
        tenantId, ...(branchId ? { branchId } : {}),
        ...(channels && channels.length ? { channel: { in: channels as never[] } } : {}),
        qaEvaluations: { none: { status: { in: ['SUBMITTED', 'ACKNOWLEDGED', 'DISPUTED', 'RESOLVED'] } } },
      },
      orderBy: { lastMessageAt: 'desc' },
    });
  }

  // ---- Sampling ----
  findSamplingRule(tenantId: string) {
    return this.prisma.qaSamplingRule.findUnique({ where: { tenantId } });
  }

  upsertSamplingRule(tenantId: string, input: { samplePercent: number; maxPerDay: number; channels?: string[] }) {
    return this.prisma.qaSamplingRule.upsert({
      where: { tenantId },
      create: { tenantId, ...input },
      update: { ...input },
    });
  }

  // ---- Flags ----
  createFlag(data: { tenantId: string; branchId: string; conversationId?: string; category: 'SECURITY' | 'HARASSMENT' | 'RELIABILITY' | 'UX' | 'ESCALATION'; flag: string; detail?: string; source: string }) {
    return this.prisma.qaFlag.create({ data: { ...data, category: data.category as never } });
  }

  findFlags(tenantId: string, branchId?: string, status?: string) {
    return this.prisma.qaFlag.findMany({ where: { tenantId, ...(branchId ? { branchId } : {}), ...(status ? { status: status as never } : {}) }, orderBy: { createdAt: 'desc' } });
  }

  findFlag(tenantId: string, id: string) {
    return this.prisma.qaFlag.findFirst({ where: { id, tenantId } });
  }

  updateFlag(id: string, status: 'OPEN' | 'CONFIRMED' | 'DISMISSED') {
    return this.prisma.qaFlag.update({ where: { id }, data: { status: status as never } });
  }

  countOpenFlags(tenantId: string, branchId?: string) {
    return this.prisma.qaFlag.count({ where: { tenantId, ...(branchId ? { branchId } : {}), status: 'OPEN' } });
  }
}
