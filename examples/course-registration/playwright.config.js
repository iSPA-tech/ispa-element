import { defineConfig, devices } from '@playwright/test'
import { env } from './e2e/environment.js'

const port = Number(process.env.PORT ?? 4481)
const url = `http://127.0.0.1:${port}`
const use = devices['Desktop Chrome']

export default defineConfig({
  testDir: './e2e',
  // One database for all tests, so one at a time.
  workers: 1,
  use: { baseURL: url },
  projects: [
    { name: 'tasks', testMatch: ['tasks.spec.js', 'remote.spec.js', 'script-form.spec.js', 'axe.spec.js'], use },
    { name: 'screenshots', testMatch: 'screenshots.spec.js', use },
  ],
  // Needs `composer setup` first.
  webServer: {
    command: `php -r "touch('database/e2e.sqlite');" && php artisan migrate:fresh --seed --force && php artisan serve --no-reload --port=${port}`,
    env,
    url,
    reuseExistingServer: false,
  },
})
