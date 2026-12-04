// UI only — branch card: full address + hours + map placeholder.
import { t } from '@/lib/i18n';
import type { PublicBranch } from '../types/website.types';
import { MapPlaceholder } from './MapPlaceholder';

export function BranchCard({ branch, showMap = true }: { branch: PublicBranch; showMap?: boolean }) {
  return (
    <article className="rounded border border-border p-4">
      <h3 className="font-bold">{branch.name}</h3>
      <p className="text-sm">{t('website.address')}: {branch.city}</p>
      <p className="text-sm text-muted-foreground">{t('website.hours')}: {t('website.working_hours')}</p>
      {showMap && <MapPlaceholder city={branch.city} />}
    </article>
  );
}
