import path from 'node:path'
import { defineConfig, devices } from '@playwright/test'

// GATE_PORT names a docs server that already runs, so the Vue and the Blade run can work side by side against it; give each its own --output.
const PORT = Number(process.env.GATE_PORT) || 4318
const root = path.resolve(import.meta.dirname, '../..')

export default defineConfig({
  testDir: 'src',
  // The blocks for Shopify are pages of a store and not examples of a component. `behaviour` is what only a real browser can show, for
  // every adapter in one run and outside the matrix of the examples. `forced-colors` is the page of states under Windows forced colours.
  testMatch: process.env.GATE_ADAPTER === 'shopify' ? 'shopify.spec.ts' : process.env.GATE_ADAPTER === 'behaviour' ? 'behaviour.spec.ts' : process.env.GATE_ADAPTER === 'forced-colors' ? 'forced-colors.spec.ts' : 'gate.spec.ts',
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
    reuseExistingServer: Boolean(process.env.GATE_PORT),
    timeout: 60_000,
  },
})
