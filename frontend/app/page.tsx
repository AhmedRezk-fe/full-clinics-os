import { t } from '@/lib/i18n';

// Foundation placeholder — replaced by the real dashboard in Slice 1.
export default function Home() {
  return (
    <main>
      <h1>{t('app.name')}</h1>
      <p>{t('app.tagline')}</p>
    </main>
  );
}
