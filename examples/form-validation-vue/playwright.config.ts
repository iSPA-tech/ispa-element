import { defineConfig, devices } from '@playwright/test'

const url = 'http://localhost:4471'

export default defineConfig({
  testDir: './e2e',
  testMatch: '*.e2e.ts',
  use: { baseURL: url },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: { command: 'npm run dev -- --port 4471 --strictPort', url, reuseExistingServer: false },
})
