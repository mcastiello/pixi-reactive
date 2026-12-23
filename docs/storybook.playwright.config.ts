import { defineConfig } from '@playwright/test';
import docsConfig from './playwright.config';

const baseURL = 'http://127.0.0.1:4176/pixi-reactive/';

export default defineConfig({
  ...docsConfig,
  testIgnore: [],
  testMatch: '**/storybook.spec.ts',
  use: { ...docsConfig.use, baseURL },
  webServer: {
    command: 'pnpm exec vite preview --outDir storybook-static --host 127.0.0.1 --port 4176 --strictPort',
    url: baseURL,
  },
});
