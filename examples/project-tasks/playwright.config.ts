import { defineConfig, devices } from '@playwright/test'

/** `PORT` picks another one when 4491 is taken; the built copy under a sub path takes the next one. */
const port = Number(process.env.PORT ?? 4491)
const url = `http://localhost:${port}`
const built = `http://localhost:${port + 1}/showcase/tasks/`

export default defineConfig({
  testDir: './e2e',
  testMatch: '*.e2e.ts',
  use: { ...devices['Desktop Chrome'] },
  projects: [
    { name: 'app', testIgnore: ['a11y.e2e.ts', 'deploy.e2e.ts'], use: { baseURL: url } },
    { name: 'built', testMatch: ['a11y.e2e.ts', 'deploy.e2e.ts'], use: { baseURL: built } },
  ],
  webServer: [
    { command: `npm run dev -- --port ${port} --strictPort`, url, reuseExistingServer: false },
    {
      command: `npx vite build --base=/showcase/tasks/ --outDir test-results/.built --emptyOutDir && npx vite preview --base=/showcase/tasks/ --outDir test-results/.built --port ${port + 1} --strictPort`,
      url: built,
      reuseExistingServer: false,
    },
  ],
})
