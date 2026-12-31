import { defineConfig, devices } from '@playwright/test'

/** `PORT` picks another one when 4471 is taken. */
const port = process.env.PORT ?? '4471'
const url = `http://localhost:${port}`

export default defineConfig({
  testDir: './e2e',
  testMatch: '*.e2e.ts',
  use: { baseURL: url },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: { command: `npm run dev -- --port ${port} --strictPort`, url, reuseExistingServer: false },
})
