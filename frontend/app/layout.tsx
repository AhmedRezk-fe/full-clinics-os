import type { ReactNode } from 'react';
import { IBM_Plex_Sans_Arabic } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/theme-provider';
import { QueryProvider } from '@/lib/query';
import { defaultLocale, isRtl } from '@/lib/i18n';

// R1 redesign: IBM Plex Sans Arabic loaded via next/font/google (self-hosted
// at build time — NOT the Google Fonts CDN, which failed in the prototype
// capture). Weights 400/500/600/700, arabic + latin subsets.
const plex = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-plex',
});

// Saudi default is Arabic (ar-SA). English via the selector, never the default.
export default function RootLayout({ children }: { children: ReactNode }) {
  const locale = defaultLocale();
  return (
    <html lang={locale} dir={isRtl(locale) ? 'rtl' : 'ltr'} className={plex.variable} suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <QueryProvider>{children}</QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
