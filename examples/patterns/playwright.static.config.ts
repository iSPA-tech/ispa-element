import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests',
  testMatch: 'static.check.ts',
  use: { baseURL: 'http://localhost:4463/showcase/patterns/' },
  webServer: { command: 'node tests/serve.mjs', url: 'http://localhost:4463/showcase/patterns/vue.html', reuseExistingServer: false },
})
