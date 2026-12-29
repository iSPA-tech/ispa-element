import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests',
  use: { baseURL: 'http://localhost:4462' },
  webServer: { command: 'php blade/render.php && npx --no-install vite', url: 'http://localhost:4462/vue.html', reuseExistingServer: false },
})
