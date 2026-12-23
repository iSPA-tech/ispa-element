import path from 'node:path'
import { defineConfig, devices } from '@playwright/test'

// GATE_PORT lets two runs (Vue and Blade, or two shards) work side by side; give each its own --output too.
const PORT = Number(process.env.GATE_PORT) || 4318
const root = path.resolve(import.meta.dirname, '../..')

export default defineConfig({
  testDir: 'src',
  testMatch: 'gate.spec.ts',
  outputDir: 'output/results',
  // GATE_PARITY=1 baseline snapshots (gitignored): written with --update-snapshots, compared with zero tolerance.
  snapshotPathTemplate: path.join(root, '.tmp/gate-parity/{arg}{ext}'),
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
