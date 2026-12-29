import { defineConfig, devices } from '@playwright/test'

const url = 'http://localhost:4461'

export default defineConfig({
  testDir: './e2e',
  testMatch: '*.e2e.ts',
  metadata: { framework: 'vue' },
  use: { baseURL: url },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: { command: 'npm run dev -- --port 4461 --strictPort', url, reuseExistingServer: false },
})
