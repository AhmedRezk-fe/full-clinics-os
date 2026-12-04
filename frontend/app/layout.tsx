import type { ReactNode } from 'react';
import './globals.css';
import { ThemeProvider } from '@/components/theme-provider';
import { ThemeToggle } from '@/components/theme-toggle';
import { QueryProvider } from '@/lib/query';
import { defaultLocale, isRtl } from '@/lib/i18n';

// Saudi default is Arabic (ar-SA). English via the selector, never the default.
export default function RootLayout({ children }: { children: ReactNode }) {
  const locale = defaultLocale();
  return (
    <html lang={locale} dir={isRtl(locale) ? 'rtl' : 'ltr'} suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <header>
            <ThemeToggle />
          </header>
          <QueryProvider>{children}</QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
