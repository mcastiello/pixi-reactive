import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['packages/**/*.{test,spec}.{js,mjs,ts,tsx}', 'docs/**/*.{test,spec}.{js,mjs,ts,tsx}'],
    exclude: ['**/node_modules/**', '**/dist/**', 'docs/e2e/**'],
    coverage: {
      include: ['packages/*/src/**/*.{ts,tsx}', 'docs/src/**/*.{ts,tsx}'],
      exclude: ['**/*.{test,spec}.{ts,tsx}', '**/index.ts', '**/types/**', '**/props/**'],
      reporter: ['text', 'lcov'],
      thresholds: { lines: 90.01, statements: 90.01, functions: 90.01, branches: 90.01 },
    },
  },
});
