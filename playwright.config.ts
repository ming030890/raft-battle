import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45_000,
  expect: {
    timeout: 8_000
  },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  outputDir: '/tmp/tiny-raft-battle-test-results',
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4175',
    viewport: { width: 390, height: 844 },
    permissions: ['clipboard-read', 'clipboard-write'],
    trace: 'off'
  },
  webServer: {
    command: 'PORT=4175 node scripts/serve.mjs',
    url: 'http://127.0.0.1:4175',
    reuseExistingServer: true,
    timeout: 15_000
  }
});
