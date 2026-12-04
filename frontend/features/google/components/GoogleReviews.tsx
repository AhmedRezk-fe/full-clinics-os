// Google reviews — UI only. Reply drafts come from the parent via a
// callback (hook mutation); this component never fetches. Ratings are
// badges, dates are formatted.
import { t } from '@/lib/i18n';
import type { GoogleReview } from '../types/google.types';

export function GoogleReviews({ reviews, onDraftReply }: {
  reviews: GoogleReview[];
  onDraftReply: (id: string) => void;
}) {
  return (
    <section className="rounded border border-border p-4">
      <h2 className="font-bold">{t('google.reviews')}</h2>
      <p className="mt-1 text-xs text-muted-foreground">{t('google.draft_only')}</p>
      {reviews.length === 0 && <p className="mt-2 text-sm text-muted-foreground">{t('google.empty')}</p>}
      <ul className="mt-2 flex flex-col gap-2">
        {reviews.map((r) => (
          <li key={r.id} className="rounded border border-border p-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold">{r.reviewerName}</span>
              <span className={`inline-block rounded-full px-2 py-0.5 ${r.rating >= 4 ? 'bg-primary/10 text-primary' : r.rating >= 3 ? 'bg-secondary text-secondary-foreground' : 'bg-destructive/10 text-destructive'}`}>
                ★ {r.rating}/5
              </span>
              {r.reviewDate && (
                <span className="text-muted-foreground">
                  {new Date(r.reviewDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                </span>
              )}
            </div>
            {r.text && <p className="mt-1">{r.text}</p>}
            {r.replyDraft && <p className="mt-1 text-muted-foreground">{t('google.reply_draft')}: {r.replyDraft}</p>}
            <button type="button" className="mt-2 rounded border border-border px-3 py-1 text-sm" onClick={() => onDraftReply(r.id)}>{t('google.draft_reply')}</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
