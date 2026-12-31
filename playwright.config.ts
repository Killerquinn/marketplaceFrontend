import { defineConfig, devices } from '@playwright/test'

// Run with: npm run e2e. The script starts everything the tests need.
export default defineConfig({
  testDir: 'e2e',
  workers: 2, // one per file: the files don't depend on each other, the tests in purchase.spec.ts do
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: process.env.E2E_WEB_URL,
    permissions: ['clipboard-read', 'clipboard-write'],
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
})
