'use client';
import { useUiStore } from '@/lib/store';
import { t } from '@/lib/i18n';
import { Icon } from '@/features/ui';

// Theme toggle (topbar/header everywhere): switches Dark ↔ Light for the
// current theme. System mode follows the device unless the user chose
// explicitly. No hardcoded colors — the `dark` class + CSS tokens do the work.
// R1: pill icon-button with a real sun/moon SVG (no text label).
export function ThemeToggle() {
  const { themeName, themeMode, setTheme } = useUiStore();
  const isDark = themeMode === 'dark';
  return (
    <button
      type="button"
      aria-label={t('ui.theme_toggle')}
      title={t('ui.theme_toggle')}
      onClick={() => setTheme(themeName, isDark ? 'light' : 'dark')}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors hover:bg-wash"
    >
      <Icon name={isDark ? 'sun' : 'moon'} size={18} />
    </button>
  );
}
