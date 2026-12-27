import { defineConfig, devices } from '@playwright/test'

const url = 'http://localhost:5311'

export default defineConfig({
  testDir: './e2e',
  testMatch: '*.e2e.ts',
  use: { baseURL: url },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // The production build, as a consumer ships it. It also checks the types of the installed packages.
  webServer: { command: 'npm run build && npm run preview -- --port 5311 --strictPort', url, reuseExistingServer: false, timeout: 120_000 },
})
