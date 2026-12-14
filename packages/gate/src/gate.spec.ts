import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { test } from '@playwright/test'
import { listContracts } from '@ispa-tech/element-contracts'
import {
  adapter, checkAxe, checkKeyboard, checkNarrow, checkNoConsoleErrors, checkReducedMotion, checkTheme, preset, type GateAction,
} from './checks.ts'

const here = import.meta.dirname
// Vue examples are components of the docs app; Blade examples are rendered to static pages before the run
// (`pnpm gate:blade`). Both keep their scripted actions in `<name>.gate.ts` next to the example.
const examplesDir = path.resolve(here, adapter === 'blade' ? '../../../apps/docs/src/blade' : '../../../apps/docs/src/examples')
const extension = adapter === 'blade' ? '.blade.php' : '.vue'
const outDir = path.resolve(here, preset === 'expressive' ? '../output/expressive' : '../output')
mkdirSync(outDir, { recursive: true })

async function loadActions(id: string, name: string): Promise<GateAction[]> {
  const file = path.join(examplesDir, id, `${name}.gate.ts`)
  return existsSync(file) ? ((await import(file)) as { gateActions?: GateAction[] }).gateActions ?? [] : []
}

// One test per contract x example x check named in the contract's `gate` list (beta and stable contracts only).
for (const contract of listContracts().filter((c) => c.status !== 'planned')) {
  const dir = path.join(examplesDir, contract.id)
  const names = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(extension)).map((f) => f.slice(0, -extension.length)) : []
  for (const name of names) {
    const example = `${contract.id}/${name}`
    test.describe(example, () => {
      for (const check of contract.gate) {
        test(`${example} ${check}`, async ({ page }) => {
          const shot = (theme: string) => path.join(outDir, `${adapter === 'blade' ? 'blade-' : ''}${contract.id}-${name}-${theme}.png`)
          switch (check) {
            case 'light':
            case 'dark':
              return checkTheme(page, example, check, shot(check), `${adapter}-${contract.id}-${name}-${check}.png`)
            case '375px':
              return checkNarrow(page, example)
            case 'keyboard':
              return checkKeyboard(page, example)
            case 'reduced-motion':
              return checkReducedMotion(page, example, await loadActions(contract.id, name))
            case 'axe':
              await checkAxe(page, example, 'light')
              return checkAxe(page, example, 'dark')
            case 'no-console-errors':
              return checkNoConsoleErrors(page, example, await loadActions(contract.id, name))
          }
        })
      }
    })
  }
}
