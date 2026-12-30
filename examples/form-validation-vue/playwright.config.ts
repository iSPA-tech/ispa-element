import { defineConfig, devices } from '@playwright/test'

const url = 'http://localhost:4473'

export default defineConfig({
  testDir: './e2e',
  testMatch: '*.e2e.ts',
  use: { baseURL: url },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: { command: 'npm run dev -- --port 4473 --strictPort', url, reuseExistingServer: false },
})
