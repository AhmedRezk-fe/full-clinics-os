'use client';
import { useEffect, type ReactNode } from 'react';
import { useUiStore } from '@/lib/store';

// Applies the chosen theme (name + Dark/Light) as CSS variables / class.
export function ThemeProvider({ children }: { children: ReactNode }) {
  const { themeName, themeMode } = useUiStore();  useEffect(() => {
    const root = document.documentElement;
    const dark =
      themeMode === 'dark' ||
      (themeMode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.classList.toggle('dark', dark);
    root.dataset.theme = themeName;
  }, [themeName, themeMode]);
  return <>{children}</>;
}
