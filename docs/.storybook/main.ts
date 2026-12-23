import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: ['../stories/*.stories.tsx'],
  staticDirs: ['../public'],
  typescript: { reactDocgen: false },
  /** Keeps the Storybook preview relocatable and delegates static asset copying to Storybook. */
  viteFinal(config) {
    return { ...config, base: './', publicDir: false };
  },
};

export default config;
