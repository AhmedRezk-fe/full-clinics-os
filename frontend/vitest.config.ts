import path from 'path';
import { defineConfig } from 'vitest/config';

// Vitest does not read tsconfig paths — the @/ alias is defined here so
// feature tests can import shared lib code exactly like the app does.
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  // Match Next.js (SWC automatic runtime): JSX in tested components must
  // not require a React value import. esbuild's default is the classic
  // React.createElement transform, which breaks icons.tsx (type-only import).
  esbuild: {
    jsx: 'automatic',
  },
  test: {
    include: ['features/**/__tests__/**/*.test.ts', 'lib/__tests__/**/*.test.ts'],
  },
});
