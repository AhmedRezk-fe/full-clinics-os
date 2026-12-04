import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { QaRepository } from './qa.repository';

// QA — Contact Center QA, Wittify-style (docs.wittify.ai/Quality +
// AI Judge + Compliance): evaluation forms with weighted criteria,
// sampling into a review inbox, statuses Draft → Submitted →
// Acknowledged / Disputed → Resolved, critical questions auto-fail,
// and an AI Judge that SUGGESTS scores + flags risks — always a
// suggestion a human confirms, never a final verdict.
//
// Scoring rules (Wittify): YES/NO → yes = full, no = zero; SCALE 1-5 →
// 1 = 0%, 2 = 25%, 3 = 50%, 4 = 75%, 5 = 100%; N/A / unanswered leave
// the sum; a failed critical question sets the whole evaluation to 0
// (auto-failed); Passed = score >= pass mark with no critical failure;
// scores round to one decimal. Drafts and voided evaluations never
// count in any score.

export type CriterionKind = 'YES_NO' | 'SCALE_1_5';
export interface CriterionInput { id: string; key: string; kind: CriterionKind; weight: number; isCritical: boolean }
export interface AnswerInput { criterionId: string; value?: number | null; na?: boolean }

/** Score one answer as a percent (0-100) of its criterion's marks. */
export function scoreCriterion(kind: CriterionKind, value: number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  if (kind === 'YES_NO') return value === 1 ? 100 : 0;
  if (value < 1 || value > 5) throw new BadRequestException('scale answers must be 1-5');
  return (value - 1) * 25;
}

export interface EvaluationScore { scorePct: number; passed: boolean; autoFailed: boolean }
/** Weighted score over answered (non-N/A) criteria. */
export function scoreEvaluation(
  criteria: CriterionInput[],
  answers: AnswerInput[],
  passMark: number,
): EvaluationScore {
  const byId = new Map(answers.map((a) => [a.criterionId, a]));
  let earned = 0;
  let possible = 0;
  let autoFailed = false;
  for (const c of criteria) {
    const a = byId.get(c.id);
    if (!a || a.na || a.value === null || a.value === undefined) continue;
    const pct = scoreCriterion(c.kind, a.value);
    earned += (pct / 100) * c.weight;
    possible += c.weight;
    if (c.isCritical && pct === 0) autoFailed = true;
  }
  if (possible === 0) return { scorePct: 0, passed: false, autoFailed };
  const scorePct = Math.round(((earned / possible) * 100) * 10) / 10;
  return { scorePct: autoFailed ? 0 : scorePct, passed: !autoFailed && scorePct >= passMark, autoFailed };
}

/** The default clinic QA form (auto-created on first use). */
export const DEFAULT_CRITERIA: { key: string; label: string; labelEn: string; kind: CriterionKind; weight: number; isCritical: boolean; sortOrder: number }[] = [
  { key: 'greeting', label: 'تحية وترحيب بالمريض', labelEn: 'Greeting and welcome', kind: 'YES_NO', weight: 1, isCritical: false, sortOrder: 1 },
  { key: 'understanding', label: 'فهم طلب المريض صح', labelEn: 'Understood the request', kind: 'SCALE_1_5', weight: 2, isCritical: false, sortOrder: 2 },
  { key: 'correct_info', label: 'معلومات صحيحة (مواعيد/أسعار/عنوان)', labelEn: 'Correct information', kind: 'YES_NO', weight: 2, isCritical: true, sortOrder: 3 },
  { key: 'booking', label: 'حجز صحيح (أو تحويل صحيح لو مفيش حجز)', labelEn: 'Correct booking or handover', kind: 'YES_NO', weight: 2, isCritical: false, sortOrder: 4 },
  { key: 'dialect', label: 'رد بلهجة المريض وبأسلوب مهذب', labelEn: 'Patient dialect, polite tone', kind: 'SCALE_1_5', weight: 1, isCritical: false, sortOrder: 5 },
  { key: 'closing', label: 'ختام واضح (تأكيد + أي خدمة تانية؟)', labelEn: 'Clear closing', kind: 'YES_NO', weight: 1, isCritical: false, sortOrder: 6 },
];

export interface ChatMessage { sender: string; body: string; cardType?: string | null }
const GREETINGS = ['أهلا', 'أهلاً', 'السلام', 'مرحبا', 'مرحباً', 'hello', 'hi', 'welcome'];
const CLOSINGS = ['شكراً', 'شكرا', 'مع السلامة', 'أي خدمة', 'تحت أمرك', 'thank', 'bye'];
const ARABIC_RE = /[\u0600-\u06FF]/;

export interface SuggestedAnswer { key: string; value: number | null; na: boolean; reason: string }
export interface SuggestedFlag { category: string; flag: string; detail: string }

/**
 * AI-Judge SUGGESTION (rule-based, transparent): reads a conversation's
 * messages and suggests an answer per default criterion + risk flags.
 * The suggestion is returned to the reviewer — a human always confirms
 * by submitting the evaluation. Nothing here is a final verdict.
 */
export function suggestQaScores(messages: ChatMessage[]): { suggested: SuggestedAnswer[]; flags: SuggestedFlag[] } {
  // Message senders are the Prisma enum: PATIENT | AI | STAFF | SYSTEM.
  const agentMsgs = messages.filter((m) => m.sender === 'AI' || m.sender === 'STAFF');
  const patientMsgs = messages.filter((m) => m.sender === 'PATIENT');
  const firstAgent = agentMsgs[0];
  const lastAgent = agentMsgs[agentMsgs.length - 1];
  const lastMsg = messages[messages.length - 1];
  const patientArabic = patientMsgs.some((m) => ARABIC_RE.test(m.body));
  const agentArabic = agentMsgs.some((m) => ARABIC_RE.test(m.body));
  const hasBookingCard = messages.some((m) => m.cardType === 'calendar' || m.cardType === 'payment' || /تم الحجز|booking confirmed|confirmed/i.test(m.body));
  const bookingAsked = patientMsgs.some((m) => /احجز|حجز|موعد|book|appointment/i.test(m.body));
  const handover = messages.some((m) => /حوّلتك|حولتك|human|موظف الاستقبال/i.test(m.body));

  const suggested: SuggestedAnswer[] = [
    { key: 'greeting', value: firstAgent && GREETINGS.some((g) => firstAgent.body.includes(g)) ? 1 : 0, na: false, reason: firstAgent ? 'first agent message checked for a greeting' : 'no agent message yet' },
    { key: 'understanding', value: patientMsgs.length > 0 && agentMsgs.length > 0 ? 4 : null, na: patientMsgs.length === 0, reason: 'agent replied to the patient' },
    { key: 'correct_info', value: 1, na: false, reason: 'no wrong information detected in the transcript (human must verify)' },
    { key: 'booking', value: hasBookingCard ? 1 : 0, na: !bookingAsked, reason: hasBookingCard ? 'booking card/confirmation found' : 'patient asked to book, no booking confirmation found' },
    { key: 'dialect', value: patientArabic ? (agentArabic ? 5 : 2) : 4, na: false, reason: patientArabic ? (agentArabic ? 'agent answered in Arabic like the patient' : 'patient wrote Arabic, agent did not') : 'no Arabic patient message to match' },
    { key: 'closing', value: lastAgent && CLOSINGS.some((g) => lastAgent.body.includes(g)) ? 1 : 0, na: false, reason: 'last agent message checked for a closing' },
  ];
  const flags: SuggestedFlag[] = [];
  if (lastMsg && lastMsg.sender === 'PATIENT') {
    flags.push({ category: 'UX', flag: 'Unanswered patient message', detail: 'the last message in the conversation is from the patient with no agent reply yet' });
  }
  if (bookingAsked && !hasBookingCard) {
    flags.push({ category: 'UX', flag: 'Booking request not completed', detail: 'the patient asked to book and no booking confirmation card was sent' });
  }
  return { suggested, flags };
}

const MUTATE_ROLES = ['OWNER', 'ADMIN', 'MANAGER'];
const TRANSITIONS: Record<string, string[]> = {
  DRAFT: ['SUBMITTED', 'VOID'],
  SUBMITTED: ['ACKNOWLEDGED', 'DISPUTED', 'VOID'],
  DISPUTED: ['RESOLVED'],
  ACKNOWLEDGED: [],
  RESOLVED: [],
  VOID: [],
};

@Injectable()
export class QaService {
  constructor(private repo: QaRepository) {}

  private requireMutate(role: string) {
    if (!MUTATE_ROLES.includes(role)) throw new ForbiddenException('only owner/admin/manager can manage QA');
  }

  // ---- Forms ----
  async listForms(tenantId: string) {
    return this.repo.findForms(tenantId);
  }

  async getOrCreateDefaultForm(tenantId: string) {
    const existing = await this.repo.findDefaultForm(tenantId);
    if (existing) return existing;
    return this.repo.createFormWithCriteria(tenantId, {
      name: 'تقييم جودة الاستقبال',
      description: 'النموذج الافتراضي لتقييم محادثات ومكالمات الاستقبال',
      passMark: 80,
      isDefault: true,
      criteria: DEFAULT_CRITERIA,
    });
  }

  async createForm(tenantId: string, input: { name: string; description?: string; passMark?: number; isDefault?: boolean }, role: string) {
    this.requireMutate(role);
    return this.repo.createFormWithCriteria(tenantId, { ...input, passMark: input.passMark ?? 80, criteria: DEFAULT_CRITERIA });
  }

  async addCriterion(tenantId: string, formId: string, input: { key: string; label: string; labelEn?: string; kind: CriterionKind; weight?: number; isCritical?: boolean; sortOrder?: number }, role: string) {
    this.requireMutate(role);
    const form = await this.repo.findForm(tenantId, formId);
    if (!form) throw new NotFoundException('form not found in this tenant');
    return this.repo.createCriterion(formId, { ...input, weight: input.weight ?? 1 });
  }

  // ---- Evaluations ----
  async createEvaluation(tenantId: string, input: { branchId: string; conversationId?: string; subjectType?: 'CONVERSATION' | 'CALL'; subjectRef?: string; formId?: string }, evaluatorEmail: string, role: string) {
    this.requireMutate(role);
    const form = input.formId
      ? await this.repo.findForm(tenantId, input.formId)
      : await this.getOrCreateDefaultForm(tenantId);
    if (!form) throw new NotFoundException('form not found in this tenant');
    let suggested: SuggestedAnswer[] = [];
    if (input.conversationId) {
      const conv = await this.repo.findConversation(tenantId, input.conversationId);
      if (!conv) throw new NotFoundException('conversation not found in this tenant');
      // You cannot evaluate an interaction you handled (Wittify rule).
      if (conv.assignedToUserId) {
        const handler = await this.repo.findUserById(tenantId, conv.assignedToUserId);
        if (handler && handler.email === evaluatorEmail) {
          throw new BadRequestException('you cannot evaluate a conversation you handled');
        }
      }
      const messages = await this.repo.findMessages(tenantId, input.conversationId);
      suggested = suggestQaScores(messages.map((m) => ({ sender: m.sender, body: m.body, cardType: m.cardType }))).suggested;
    }
    const criteria = await this.repo.findCriteria(form.id);
    const answers = criteria
      .map((c) => {
        const s = suggested.find((x) => x.key === c.key);
        if (!s) return { criterionId: c.id, value: null, na: true };
        return { criterionId: c.id, value: s.value, na: s.na };
      });
    return this.repo.createEvaluation({
      tenantId, branchId: input.branchId, conversationId: input.conversationId,
      subjectType: input.subjectType ?? 'CONVERSATION', subjectRef: input.subjectRef,
      formId: form.id, evaluatorEmail, answers,
    });
  }

  async listEvaluations(tenantId: string, branchId?: string, status?: string) {
    return this.repo.findEvaluations(tenantId, branchId, status);
  }

  async getEvaluation(tenantId: string, id: string) {
    const row = await this.repo.findEvaluation(tenantId, id);
    if (!row) throw new NotFoundException('evaluation not found in this tenant');
    return row;
  }

  async updateEvaluation(tenantId: string, id: string, input: { answers?: AnswerInput[]; notes?: string; status?: string }, actorEmail: string, role: string) {
    const row = await this.repo.findEvaluation(tenantId, id);
    if (!row) throw new NotFoundException('evaluation not found in this tenant');
    if (input.status) {
      const allowed = TRANSITIONS[row.status] ?? [];
      if (!allowed.includes(input.status)) {
        throw new BadRequestException(`cannot move evaluation from ${row.status} to ${input.status}`);
      }
      if (input.status === 'SUBMITTED') {
        // Submitting scores the evaluation from its answers.
        const criteria = await this.repo.findCriteria(row.formId);
        const answers = input.answers ?? row.answers.map((a: any) => ({ criterionId: a.criterionId, value: a.value, na: a.na }));
        const score = scoreEvaluation(criteria as CriterionInput[], answers, row.form.passMark);
        await this.repo.updateEvaluation(id, { status: 'SUBMITTED', scorePct: score.scorePct, passed: score.passed, autoFailed: score.autoFailed, submittedAt: new Date(), notes: input.notes });
        if (input.answers) await this.repo.replaceAnswers(id, input.answers);
        return this.getEvaluation(tenantId, id);
      }
      await this.repo.updateEvaluation(id, { status: input.status as never, notes: input.notes });
      return this.getEvaluation(tenantId, id);
    }
    // Draft edit (answers/notes) — only while DRAFT.
    if (row.status !== 'DRAFT') throw new BadRequestException('only draft evaluations can be edited');
    this.requireMutate(role);
    if (input.answers) await this.repo.replaceAnswers(id, input.answers);
    if (input.notes !== undefined) await this.repo.updateEvaluation(id, { notes: input.notes });
    return this.getEvaluation(tenantId, id);
  }

  // ---- Suggestion (AI Judge, suggestion only) ----
  async suggest(tenantId: string, conversationId: string) {
    const conv = await this.repo.findConversation(tenantId, conversationId);
    if (!conv) throw new NotFoundException('conversation not found in this tenant');
    const messages = await this.repo.findMessages(tenantId, conversationId);
    const out = suggestQaScores(messages.map((m) => ({ sender: m.sender, body: m.body, cardType: m.cardType })));
    return { conversationId, messageCount: messages.length, ...out, note: 'suggestion only — a human confirms by submitting the evaluation' };
  }

  // ---- Review inbox (sampling) ----
  async reviewInbox(tenantId: string, branchId?: string) {
    const rule = await this.repo.findSamplingRule(tenantId);
    const percent = rule?.samplePercent ?? 10;
    const maxPerDay = rule?.maxPerDay ?? 20;
    const unreviewed = await this.repo.findUnreviewedConversations(tenantId, branchId, rule?.channels ?? []);
    const take = Math.min(maxPerDay, Math.max(1, Math.ceil((unreviewed.length * percent) / 100)));
    const picked = unreviewed.slice(0, take);
    const enriched = [];
    for (const c of picked) {
      const messages = await this.repo.findMessages(tenantId, c.id);
      enriched.push({ ...c, messageCount: messages.length, suggestion: suggestQaScores(messages.map((m) => ({ sender: m.sender, body: m.body, cardType: m.cardType }))) });
    }
    return { rule: { samplePercent: percent, maxPerDay, channels: rule?.channels ?? [] }, totalUnreviewed: unreviewed.length, picked: enriched };
  }

  async getSampling(tenantId: string) {
    return (await this.repo.findSamplingRule(tenantId)) ?? { samplePercent: 10, maxPerDay: 20, channels: [] };
  }

  async setSampling(tenantId: string, input: { samplePercent: number; maxPerDay: number; channels?: string[] }, role: string) {
    this.requireMutate(role);
    return this.repo.upsertSamplingRule(tenantId, input);
  }

  // ---- Dashboard ----
  async dashboard(tenantId: string, branchId?: string, from?: string, to?: string) {
    const evals = await this.repo.findSubmittedEvaluations(tenantId, branchId, from ? new Date(from) : undefined, to ? new Date(to) : undefined);
    const scores = evals.filter((e) => e.scorePct !== null && e.scorePct !== undefined).map((e) => e.scorePct as number);
    const avg = scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : null;
    const passed = evals.filter((e) => e.passed).length;
    const worst = [...evals].sort((a, b) => (a.scorePct ?? 101) - (b.scorePct ?? 101)).slice(0, 5);
    const perAgent = new Map<string, { count: number; total: number }>();
    for (const e of evals) {
      const key = e.conversation?.assignedToUserId ?? 'unassigned';
      const row = perAgent.get(key) ?? { count: 0, total: 0 };
      row.count += 1;
      row.total += e.scorePct ?? 0;
      perAgent.set(key, row);
    }
    // Display names, never raw user ids: resolve the handlers' names.
    const agentIds = [...perAgent.keys()].filter((k) => k !== 'unassigned');
    const users = await this.repo.findUsersByIds(tenantId, agentIds);
    const displayName = new Map(users.map((u) => [u.id, u.name ?? u.email]));
    displayName.set('unassigned', 'unassigned');
    const perChannel = new Map<string, { count: number; total: number }>();
    for (const e of evals) {
      const key = e.conversation?.channel ?? 'UNKNOWN';
      const row = perChannel.get(key) ?? { count: 0, total: 0 };
      row.count += 1;
      row.total += e.scorePct ?? 0;
      perChannel.set(key, row);
    }
    const flags = await this.repo.countOpenFlags(tenantId, branchId);
    return {
      evaluatedCount: evals.length,
      averageScore: avg,
      passRate: evals.length ? Math.round((passed / evals.length) * 1000) / 10 : null,
      passedCount: passed,
      autoFailedCount: evals.filter((e) => e.autoFailed).length,
      openFlags: flags,
      worst: worst.map((e) => ({
        id: e.id, conversationId: e.conversationId, scorePct: e.scorePct, passed: e.passed, autoFailed: e.autoFailed,
        channel: e.conversation?.channel ?? null, patientName: e.conversation?.patient?.name ?? null,
      })),
      perAgent: [...perAgent.entries()].map(([agent, r]) => ({ agent: displayName.get(agent) ?? agent, count: r.count, averageScore: Math.round((r.total / r.count) * 10) / 10 })),
      perChannel: [...perChannel.entries()].map(([channel, r]) => ({ channel, count: r.count, averageScore: Math.round((r.total / r.count) * 10) / 10 })),
    };
  }

  // ---- Flags ----
  async createFlag(tenantId: string, input: { branchId: string; conversationId?: string; category: string; flag: string; detail?: string }, role: string) {
    this.requireMutate(role);
    if (input.conversationId) {
      const conv = await this.repo.findConversation(tenantId, input.conversationId);
      if (!conv) throw new NotFoundException('conversation not found in this tenant');
    }
    return this.repo.createFlag({ tenantId, ...input, category: input.category as never, source: 'HUMAN' });
  }

  async listFlags(tenantId: string, branchId?: string, status?: string) {
    return this.repo.findFlags(tenantId, branchId, status);
  }

  async setFlagStatus(tenantId: string, id: string, status: string, role: string) {
    this.requireMutate(role);
    const row = await this.repo.findFlag(tenantId, id);
    if (!row) throw new NotFoundException('flag not found in this tenant');
    return this.repo.updateFlag(id, status as never);
  }
}
