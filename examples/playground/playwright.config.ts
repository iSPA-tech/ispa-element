import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  workers: 2,
  webServer: [
    { command: 'npx --no-install vite --port 4471 --strictPort', url: 'http://localhost:4471/tests/e2e/pairs.html', reuseExistingServer: false },
    // The built pages, with the content security policy of the documentation site.
    { command: 'npx --no-install vite preview --port 4472 --strictPort --base /showcase/playground/', url: 'http://localhost:4472/showcase/playground/vue.html', reuseExistingServer: false },
  ],
})
