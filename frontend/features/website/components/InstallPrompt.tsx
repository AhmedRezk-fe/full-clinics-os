'use client';
// UI only — PWA install prompt. Listens for beforeinstallprompt and shows
// a button; the browser decides if/when install is offered.
import { useEffect, useState } from 'react';
import { t } from '@/lib/i18n';

export function InstallPrompt() {
  const [deferred, setDeferred] = useState<any>(null);
  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); setDeferred(e); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);
  if (!deferred) return null;
  return (
    <div className="fixed inset-x-4 bottom-16 rounded border border-border bg-background p-3 text-sm shadow">
      <p>{t('website.install_prompt')}</p>
      <button
        className="mt-2 rounded bg-primary px-3 py-1 text-primary-foreground"
        onClick={async () => { await deferred.prompt(); setDeferred(null); }}
      >
        {t('website.install_app')}
      </button>
    </div>
  );
}
