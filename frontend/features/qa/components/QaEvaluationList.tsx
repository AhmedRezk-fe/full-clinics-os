// QA evaluation list — UI only, table with badges. Status transitions
// come from the parent via onTransition (a hook mutation); this
// component never fetches. No raw IDs: the conversation shows the
// patient name + channel, the form shows its name.
import { t } from '@/lib/i18n';
import type { QaEvaluation, QaEvaluationStatus } from '../types/qa.types';

const STATUS_KEY: Record<QaEvaluationStatus, string> = {
  DRAFT: 'qa.draft', SUBMITTED: 'qa.submitted', ACKNOWLEDGED: 'qa.acknowledged',
  DISPUTED: 'qa.disputed', RESOLVED: 'qa.resolved', VOID: 'qa.voided',
};

const STATUS_BADGE: Record<QaEvaluationStatus, string> = {
  DRAFT: 'bg-muted text-muted-foreground',
  SUBMITTED: 'bg-primary/10 text-primary',
  ACKNOWLEDGED: 'bg-secondary text-secondary-foreground',
  DISPUTED: 'bg-destructive/10 text-destructive',
  RESOLVED: 'bg-primary text-primary-foreground',
  VOID: 'bg-muted text-muted-foreground',
};

function formatDate(iso?: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function QaEvaluationList({ evaluations, onTransition }: {
  evaluations: QaEvaluation[];
  onTransition: (id: string, status: QaEvaluationStatus) => void;
}) {
  if (evaluations.length === 0) return <p className="text-sm text-muted-foreground">{t('qa.empty')}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground">
            <th className="py-2 pr-2 font-medium">{t('qa.score')}</th>
            <th className="py-2 pr-2 font-medium">{t('qa.status')}</th>
            <th className="py-2 pr-2 font-medium">{t('qa.form')}</th>
            <th className="py-2 pr-2 font-medium">{t('qa.patient')}</th>
            <th className="py-2 pr-2 font-medium">{t('qa.channel')}</th>
            <th className="py-2 pr-2 font-medium">{t('qa.evaluator')}</th>
            <th className="py-2 pr-2 font-medium">{t('qa.date')}</th>
            <th className="py-2 font-medium"><span className="sr-only">actions</span></th>
          </tr>
        </thead>
        <tbody>
          {evaluations.map((e) => {
            const scoreBadge = e.scorePct === null || e.scorePct === undefined
              ? 'bg-muted text-muted-foreground'
              : e.passed ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive';
            return (
              <tr key={e.id} className="border-b border-border align-top">
                <td className="py-2 pr-2">
                  <span className={`inline-block rounded-full px-2 py-0.5 font-bold ${scoreBadge}`}>
                    {e.scorePct === null || e.scorePct === undefined ? '—' : `${e.scorePct}%`}
                  </span>
                  {e.autoFailed && <span className="ml-1 text-xs text-destructive">{t('qa.auto_failed')}</span>}
                </td>
                <td className="py-2 pr-2">
                  <span className={`inline-block rounded-full px-2 py-0.5 ${STATUS_BADGE[e.status]}`}>{t(STATUS_KEY[e.status])}</span>
                </td>
                <td className="py-2 pr-2">{e.form.name}</td>
                <td className="py-2 pr-2">{e.conversation?.patient?.name ?? '—'}</td>
                <td className="py-2 pr-2">{e.conversation?.channel ?? '—'}</td>
                <td className="py-2 pr-2">{e.evaluatorEmail}</td>
                <td className="py-2 pr-2">{formatDate(e.submittedAt ?? e.createdAt)}</td>
                <td className="py-2">
                  <span className="flex flex-wrap gap-2">
                    {e.status === 'DRAFT' && (
                      <>
                        <button type="button" className="rounded bg-primary px-3 py-1 text-primary-foreground" onClick={() => onTransition(e.id, 'SUBMITTED')}>{t('qa.submit')}</button>
                        <button type="button" className="rounded border border-border px-3 py-1" onClick={() => onTransition(e.id, 'VOID')}>{t('qa.void')}</button>
                      </>
                    )}
                    {e.status === 'SUBMITTED' && (
                      <>
                        <button type="button" className="rounded border border-border px-3 py-1" onClick={() => onTransition(e.id, 'ACKNOWLEDGED')}>{t('qa.acknowledge')}</button>
                        <button type="button" className="rounded border border-border px-3 py-1" onClick={() => onTransition(e.id, 'DISPUTED')}>{t('qa.dispute')}</button>
                      </>
                    )}
                    {e.status === 'DISPUTED' && (
                      <button type="button" className="rounded bg-primary px-3 py-1 text-primary-foreground" onClick={() => onTransition(e.id, 'RESOLVED')}>{t('qa.resolve')}</button>
                    )}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
