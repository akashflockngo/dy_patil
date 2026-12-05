import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.js';

export default mergeConfig(
  viteConfig({ mode: 'test', command: 'serve', isSsrBuild: false }),
  defineConfig({
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/test/setup.js',
      css: false,
      // unit tests run in demo mode whatever a developer's .env says (it may point at a live endpoint)
      env: { VITE_CRM_ENDPOINT: '' },
      exclude: ['node_modules/**', 'tests/e2e/**', '.asset-backup/**', '_unused-assets/**']
    }
  })
);
