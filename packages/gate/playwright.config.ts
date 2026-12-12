import path from 'node:path'
import { defineConfig, devices } from '@playwright/test'

const PORT = 4318
const root = path.resolve(import.meta.dirname, '../..')

export default defineConfig({
  testDir: 'src',
  testMatch: 'gate.spec.ts',
  outputDir: 'output/results',
  reporter: [['list']],
  // One worker: the reduced-motion check has a 50ms budget and must not compete for frames.
  workers: 1,
  use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${PORT}` },
  // The gate starts the docs app itself and stops it afterwards.
  webServer: {
    command: `pnpm --filter @ispa-tech/element-docs exec vite --port ${PORT} --strictPort`,
    cwd: root,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
})
