import { defineConfig, devices } from '@playwright/test'

const url = 'http://localhost:4462'

export default defineConfig({
  testDir: './e2e',
  testMatch: '*.e2e.ts',
  metadata: { framework: 'react' },
  use: { baseURL: url },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: { command: 'npm run dev -- --port 4462 --strictPort', url, reuseExistingServer: false },
})
