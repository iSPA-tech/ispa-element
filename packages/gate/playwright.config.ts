import path from 'node:path'
import { defineConfig, devices } from '@playwright/test'

// GATE_PORT names a docs server that already runs, so the Vue and the Blade run can work side by side against it; give each its own --output.
const PORT = Number(process.env.GATE_PORT) || 4318
const root = path.resolve(import.meta.dirname, '../..')

/** The files of a gate that is not the matrix of the examples. */
const SPECS: Record<string, string[]> = {
  shopify: ['shopify.spec.ts'],
  behaviour: ['behaviour.spec.ts', 'blur-cancel.spec.ts', 'server-search.spec.ts', 'shared-state.spec.ts', 'select-toast-a11y.spec.ts', 'toast-touch.spec.ts', 'typed-tags.spec.ts', 'select-many.spec.ts', 'table-fixed.spec.ts', 'table-fit.spec.ts', 'react-form.spec.ts'],
  'blade-forms': ['blade-forms.spec.ts'],
  'data-integrity': ['data-integrity.spec.ts', 'browser-lifecycle.spec.ts', 'tree-lazy.spec.ts', 'input-method.spec.ts'],
  'embed-privacy': ['embed-privacy.spec.ts'],
  'forced-colors': ['forced-colors.spec.ts'],
  'stacked-modal': ['stacked-modal.spec.ts', 'focus-return.spec.ts', 'dialog-stack.spec.ts', 'escape-order.spec.ts', 'modal-inert.spec.ts'],
}

export default defineConfig({
  testDir: 'src',
  // The blocks for Shopify are pages of a store and not examples of a component. `behaviour` is what only a real browser can show, for
  // every adapter in one run and outside the matrix of the examples. `forced-colors` is the page of states under Windows forced colours.
  // `stacked-modal` is a modal over a modal, in every adapter, and where the focus goes when the button that opened a dialog is gone or loading, and the order Escape closes in.
  // `blade-forms` is the Blade forms against a Laravel application: what the server receives, and the page after a refused request.
  // `data-integrity` is what a form sends: old, half typed, late and doubled values, in every adapter, and the rights in a tree whose children load later.
  // `embed-privacy` is what the Blade embed asks of third parties, on the network.
  testMatch: SPECS[process.env.GATE_ADAPTER ?? ''] ?? 'gate.spec.ts',
  outputDir: 'output/results',
  // GATE_PARITY=1 baseline snapshots (gitignored): written with --update-snapshots, compared with zero tolerance.
  snapshotPathTemplate: path.join(root, '.tmp/gate-parity/{arg}{ext}'),
  reporter: [['list']],
  // One worker: the reduced-motion check has a 50ms budget and must not compete for frames.
  workers: 1,
  // GATE_BROWSER=firefox is the optional second run of the forced-colours page (`gate:forced-colors:cross`): Firefox emulates the mode too.
  // Playwright's WebKit only answers the media query and keeps the page's own colours, so there is no run for it.
  // GATE_BROWSER=webkit is a local run of the behaviour and stacked-modal specs only; no workflow and no script uses it.
  use: { ...devices[process.env.GATE_BROWSER === 'firefox' ? 'Desktop Firefox' : process.env.GATE_BROWSER === 'webkit' ? 'Desktop Safari' : 'Desktop Chrome'], baseURL: `http://localhost:${PORT}`,
    // On CI a failed case leaves its trace and a screenshot, which the workflow uploads.
    ...(process.env.CI ? { trace: 'retain-on-failure' as const, screenshot: 'only-on-failure' as const } : {}) },
  // The gate starts the docs app itself and stops it afterwards.
  webServer: {
    command: `pnpm --filter @ispa-tech/element-docs exec vite --port ${PORT} --strictPort`,
    cwd: root,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: Boolean(process.env.GATE_PORT),
    timeout: 60_000,
  },
})
