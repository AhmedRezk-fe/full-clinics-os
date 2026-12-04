import type { ReactNode } from 'react';
import './globals.css';
import { ThemeProvider } from '@/components/theme-provider';
import { QueryProvider } from '@/lib/query';
import { defaultLocale, isRtl } from '@/lib/i18n';

// Saudi default is Arabic (ar-SA). English via the selector, never the default.
// Polish slice: the bare header with only a ThemeToggle is gone — the
// dashboard Topbar (features/shell) owns the toggle now; public pages get
// their own headers in their slices (marketing site is a later slice).
export default function RootLayout({ children }: { children: ReactNode }) {
  const locale = defaultLocale();
  return (
    <html lang={locale} dir={isRtl(locale) ? 'rtl' : 'ltr'} suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <QueryProvider>{children}</QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
