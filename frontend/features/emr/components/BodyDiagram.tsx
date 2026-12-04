// BodyDiagram — pure UI: clickable front/back body regions for dermatology.
// No fetch, no useQuery. The selected region + lesion + grade go to the
// parent via onChange (stored as visit templateData).
import { t } from '@/lib/i18n';

const FRONT = ['face', 'scalp', 'neck', 'chest', 'arms', 'hands'];
const BACK = ['back', 'legs', 'feet'];
const LESIONS = ['acne', 'psoriasis', 'eczema', 'mole', 'rash', 'other'];

export interface BodyDiagramValue { region?: string; lesion?: string; grade?: number }
export function BodyDiagram({ value, onChange }: { value: BodyDiagramValue; onChange: (next: BodyDiagramValue) => void }) {
  const pick = (region: string) => onChange({ ...value, region });
  return (
    <div className="space-y-2">
      <h3 className="font-bold">{t('emr.body_diagram')}</h3>
      <div className="flex gap-4">
        <div>
          <div className="text-xs text-muted-foreground">Front</div>
          <div className="flex flex-col gap-1">
            {FRONT.map((r) => (
              <button key={r} type="button" onClick={() => pick(r)}
                className={`rounded border px-2 py-1 text-sm ${value.region === r ? 'bg-primary text-primary-foreground' : ''}`}>{r}</button>
            ))}
          </div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Back</div>
          <div className="flex flex-col gap-1">
            {BACK.map((r) => (
              <button key={r} type="button" onClick={() => pick(r)}
                className={`rounded border px-2 py-1 text-sm ${value.region === r ? 'bg-primary text-primary-foreground' : ''}`}>{r}</button>
            ))}
          </div>
        </div>
      </div>
      <label className="block text-sm">{t('emr.body_region')}: <strong>{value.region ?? '—'}</strong></label>
      <div className="flex gap-2">
        <select className="rounded border p-2" value={value.lesion ?? ''} onChange={(e) => onChange({ ...value, lesion: e.target.value })}>
          <option value="">—</option>
          {LESIONS.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
        <input type="number" min={1} max={4} className="w-20 rounded border p-2" placeholder="1-4"
          value={value.grade ?? ''} onChange={(e) => onChange({ ...value, grade: Number(e.target.value) || undefined })} />
      </div>
    </div>
  );
}
