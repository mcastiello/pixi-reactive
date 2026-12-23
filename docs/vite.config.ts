import { defineConfig } from 'vite';

export default defineConfig({
  base: '/pixi-reactive/',
  resolve: {
    dedupe: ['pixi.js', 'react', 'react-dom'],
  },
});
