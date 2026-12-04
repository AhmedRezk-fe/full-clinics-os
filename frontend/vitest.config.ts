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
  test: {
    include: ['features/**/__tests__/**/*.test.ts', 'lib/__tests__/**/*.test.ts'],
  },
});
