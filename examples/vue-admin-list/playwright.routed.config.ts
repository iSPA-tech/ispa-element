import { defineConfig, devices } from '@playwright/test'

const url = 'http://localhost:5351'

// The screen inside an app with a router. It has its own server, so the tests of the plain screen do not need a router.
export default defineConfig({
  testDir: './e2e-routed',
  testMatch: '*.e2e.ts',
  use: { baseURL: url, testIdAttribute: 'data-test' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: { command: 'npm run dev:routed -- --port 5351 --strictPort', url, reuseExistingServer: false },
})
