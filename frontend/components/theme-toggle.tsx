'use client';
import { useUiStore } from '@/lib/store';

// Theme toggle (topbar/header everywhere): switches Dark ↔ Light for the
// current theme. System mode follows the device unless the user chose
// explicitly. No hardcoded colors — the `dark` class + CSS tokens do the work.
export function ThemeToggle() {
  const { themeName, themeMode, setTheme } = useUiStore();
  const isDark = themeMode === 'dark';
  return (
    <button
      type="button"
      aria-label="toggle theme"
      onClick={() => setTheme(themeName, isDark ? 'light' : 'dark')}
    >
      {isDark ? 'Light' : 'Dark'}
    </button>
  );
}
