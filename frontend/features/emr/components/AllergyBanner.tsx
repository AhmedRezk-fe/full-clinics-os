// AllergyBanner — pure UI: red banner listing the patient's allergies.
// No fetch, no useQuery. The alert text comes from the Backend.
import { t } from '@/lib/i18n';
import type { Allergy } from '../types/emr.types';

export function AllergyBanner({ allergies, alert }: { allergies: Allergy[]; alert?: string[] }) {
  if (!allergies.length && !alert?.length) return null;
  return (
    <div className="rounded border border-red-300 bg-red-50 p-3 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100">
      <div className="font-bold">{t('emr.allergy_alert')}</div>
      {allergies.length > 0 && (
        <div>{t('emr.allergies')}: {allergies.map((a) => a.allergen).join(', ')}</div>
      )}
      {alert?.map((a) => <div key={a}>⚠ {a}</div>)}
    </div>
  );
}
