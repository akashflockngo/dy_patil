// Cross-browser end-to-end tests against the production build.
//   npm run build && npm run test:e2e
// Engines: Chromium, Chrome, Edge, Firefox, WebKit (Safari's engine), plus Android and iPhone emulation.
import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
// Headless Chromium otherwise renders WebGL on the CPU (SwiftShader), which is far slower than any real device.
const gpu = { launchOptions: { args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=default'] } };
const installed = (process.env.E2E_CHANNELS ?? 'chrome,msedge').split(',').filter(Boolean);

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 480_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 2,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  },
  webServer: {
    command: `node scripts/serve-dist.mjs ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
    // every browser shares 127.0.0.1, so lift the per-IP enquiry limit for the test run only
    env: { ENQUIRY_RATE_MAX: '1000' },
    timeout: 30_000
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], ...gpu } },
    ...installed.map((channel) => ({ name: channel, use: { ...devices['Desktop Chrome'], channel, ...gpu } })),
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'android', use: { ...devices['Pixel 7'], ...gpu } },
    { name: 'iphone', use: { ...devices['iPhone 14'] } }
  ]
});
