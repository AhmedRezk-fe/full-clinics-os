// QA types — mirror the Backend models (qa.dto.ts / schema.prisma).
export type QaCriterionKind = 'YES_NO' | 'SCALE_1_5';
export interface QaCriterion { id: string; key: string; label: string; labelEn?: string | null; kind: QaCriterionKind; weight: number; isCritical: boolean; sortOrder: number }
export interface QaForm { id: string; name: string; description?: string | null; passMark: number; isDefault: boolean; criteria: QaCriterion[] }
export interface QaAnswer { id: string; criterionId: string; value?: number | null; na: boolean; comment?: string | null }
export type QaEvaluationStatus = 'DRAFT' | 'SUBMITTED' | 'ACKNOWLEDGED' | 'DISPUTED' | 'RESOLVED' | 'VOID';
export interface QaEvaluation {
  id: string; branchId: string; conversationId?: string | null; subjectType: string; subjectRef?: string | null;
  formId: string; evaluatorEmail: string; status: QaEvaluationStatus;
  scorePct?: number | null; passed?: boolean | null; autoFailed: boolean; notes?: string | null;
  answers: QaAnswer[]; form: QaForm; createdAt: string; submittedAt?: string | null;
  conversation?: { channel: string; patient?: { name: string } | null } | null;
}
export interface QaSuggestedAnswer { key: string; value: number | null; na: boolean; reason: string }
export interface QaSuggestedFlag { category: string; flag: string; detail: string }
export interface QaSuggestion { conversationId: string; messageCount: number; suggested: QaSuggestedAnswer[]; flags: QaSuggestedFlag[]; note: string }
export interface QaReviewInboxItem { id: string; branchId: string; channel: string; status: string; lastMessageAt?: string | null; messageCount: number; suggestion: { suggested: QaSuggestedAnswer[]; flags: QaSuggestedFlag[] } }
export interface QaReviewInboxData { rule: { samplePercent: number; maxPerDay: number; channels: string[] }; totalUnreviewed: number; picked: QaReviewInboxItem[] }
export interface QaSampling { samplePercent: number; maxPerDay: number; channels: string[] }
export interface QaDashboard {
  evaluatedCount: number; averageScore: number | null; passRate: number | null; passedCount: number; autoFailedCount: number; openFlags: number;
  worst: { id: string; conversationId?: string | null; scorePct?: number | null; passed?: boolean | null; autoFailed: boolean; channel?: string | null; patientName?: string | null }[];
  perAgent: { agent: string; count: number; averageScore: number }[];
  perChannel: { channel: string; count: number; averageScore: number }[];
}
export type QaFlagCategory = 'SECURITY' | 'HARASSMENT' | 'RELIABILITY' | 'UX' | 'ESCALATION';
export type QaFlagStatus = 'OPEN' | 'CONFIRMED' | 'DISMISSED';
export interface QaFlag { id: string; branchId: string; conversationId?: string | null; category: QaFlagCategory; flag: string; detail?: string | null; source: string; status: QaFlagStatus; createdAt: string }
