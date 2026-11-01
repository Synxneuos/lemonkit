import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  worker: { format: 'es' },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 7000,
  },
  optimizeDeps: { exclude: ['@mlc-ai/web-llm'] },
});
