// UI only — map placeholder. No Maps API key is wired in this slice:
// the card shows the full address + a Google Maps link. A live embed
// (Google Maps Embed API, key on the server) is a follow-up.
import { t } from '@/lib/i18n';

export function MapPlaceholder({ city, address }: { city: string; address?: string }) {
  const query = encodeURIComponent([address, city].filter(Boolean).join(', '));
  return (
    <div className="mt-2 rounded bg-muted p-3 text-sm">
      <p>{t('website.map_note')}</p>
      <a className="text-primary underline" href={`https://www.google.com/maps/search/?api=1&query=${query}`} target="_blank" rel="noreferrer">
        {t('website.open_map')}
      </a>
    </div>
  );
}
