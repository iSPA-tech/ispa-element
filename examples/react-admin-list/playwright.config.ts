import { defineConfig, devices } from '@playwright/test'

const url = 'http://localhost:4481'

export default defineConfig({
  testDir: './e2e',
  testMatch: '*.e2e.ts',
  use: { baseURL: url, testIdAttribute: 'data-test' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: { command: 'npm run dev -- --port 4481 --strictPort', url, reuseExistingServer: false },
})
