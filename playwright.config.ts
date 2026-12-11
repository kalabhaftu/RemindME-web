import { defineConfig } from '@playwright/test'

const baseURL = 'http://localhost:3020'

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  reporter: 'list',
  use: {
    baseURL,
    browserName: 'chromium',
    channel: process.env.PLAYWRIGHT_USE_SYSTEM_CHROME === '1' ? 'chrome' : undefined,
    headless: true,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev -- --hostname 0.0.0.0 --port 3020',
    url: `${baseURL}/login`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
