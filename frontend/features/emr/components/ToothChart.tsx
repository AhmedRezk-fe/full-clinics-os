// ToothChart — pure UI: interactive FDI tooth chart (11-18, 21-28, 31-38,
// 41-48). Click a tooth to cycle its status. No fetch, no useQuery.
// Status colors are Tailwind tokens (no hardcoded hex).
import { t } from '@/lib/i18n';

const STATUSES = ['healthy', 'caries', 'filling', 'crown', 'missing', 'implant'] as const;
const STATUS_CLASS: Record<string, string> = {
  healthy: 'bg-emerald-100 dark:bg-emerald-900',
  caries: 'bg-red-300 dark:bg-red-800',
  filling: 'bg-amber-200 dark:bg-amber-800',
  crown: 'bg-sky-200 dark:bg-sky-800',
  missing: 'bg-zinc-300 dark:bg-zinc-700 line-through',
  implant: 'bg-violet-200 dark:bg-violet-800',
};
const ROWS: string[][] = [
  ['18', '17', '16', '15', '14', '13', '12', '11', '21', '22', '23', '24', '25', '26', '27', '28'],
  ['48', '47', '46', '45', '44', '43', '42', '41', '31', '32', '33', '34', '35', '36', '37', '38'],
];

export function ToothChart({ value, onChange }: { value: Record<string, string>; onChange: (next: Record<string, string>) => void }) {
  const cycle = (tooth: string) => {
    const cur = value[tooth] ?? 'healthy';
    const next = STATUSES[(STATUSES.indexOf(cur as (typeof STATUSES)[number]) + 1) % STATUSES.length];
    onChange({ ...value, [tooth]: next });
  };
  return (
    <div className="space-y-2">
      <h3 className="font-bold">{t('emr.tooth_chart')}</h3>
      {ROWS.map((row, i) => (
        <div key={i} className="flex flex-wrap gap-1">
          {row.map((tooth) => (
            <button key={tooth} type="button" onClick={() => cycle(tooth)} title={`${t('emr.tooth')} ${tooth}: ${value[tooth] ?? 'healthy'}`}
              className={`h-9 w-9 rounded border text-xs ${STATUS_CLASS[value[tooth] ?? 'healthy']}`}>
              {tooth}
            </button>
          ))}
        </div>
      ))}
      <p className="text-xs text-muted-foreground">{STATUSES.join(' · ')}</p>
    </div>
  );
}
