// QA review inbox — UI only. Shows sampled unreviewed conversations
// with the AI-Judge suggestion; the parent creates the draft evaluation.
// Suggestions use the translated criterion labels, flags are badges.
import { t } from '@/lib/i18n';
import type { QaReviewInboxItem } from '../types/qa.types';

const CRITERION_KEY: Record<string, string> = {
  greeting: 'qa.criteria_greeting', understanding: 'qa.criteria_understanding',
  correct_info: 'qa.criteria_correct_info', booking: 'qa.criteria_booking',
  dialect: 'qa.criteria_dialect', closing: 'qa.criteria_closing',
};

export function QaReviewInbox({ items, onReview }: {
  items: QaReviewInboxItem[];
  onReview: (conversationId: string, branchId: string) => void;
}) {
  if (items.length === 0) return <p className="text-sm text-muted-foreground">{t('qa.empty')}</p>;
  return (
    <ul className="flex flex-col gap-2">
      {items.map((c) => (
        <li key={c.id} className="rounded border border-border p-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="inline-block rounded-full bg-secondary px-2 py-0.5 text-secondary-foreground">{c.channel}</span>
            <span className="text-muted-foreground">
              {c.messageCount} {t('qa.unreviewed')}
              {c.lastMessageAt ? ` — ${new Date(c.lastMessageAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}` : ''}
            </span>
            <button type="button" className="rounded bg-primary px-3 py-1 text-sm text-primary-foreground" onClick={() => onReview(c.id, c.branchId)}>{t('qa.new_evaluation')}</button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{t('qa.suggestion_note')}</p>
          <ul className="mt-1 flex flex-col gap-1 text-sm">
            {c.suggestion.suggested.map((s) => (
              <li key={s.key}>{t(CRITERION_KEY[s.key] ?? 'qa.score')}: {s.na ? t('qa.na') : s.value}</li>
            ))}
          </ul>
          {c.suggestion.flags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {c.suggestion.flags.map((f) => (
                <span key={f.flag} className="inline-block rounded-full bg-destructive/10 px-2 py-0.5 text-xs text-destructive">{f.flag}</span>
              ))}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
