import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { test } from '@playwright/test'
import { listContracts } from '@ispa-tech/element-contracts'
import {
  checkAxe, checkKeyboard, checkNarrow, checkNoConsoleErrors, checkReducedMotion, checkTheme, type GateAction,
} from './checks.ts'

const here = import.meta.dirname
const examplesDir = path.resolve(here, '../../../apps/docs/src/examples')
const outDir = path.resolve(here, '../output')
mkdirSync(outDir, { recursive: true })

async function loadActions(id: string, name: string): Promise<GateAction[]> {
  const file = path.join(examplesDir, id, `${name}.gate.ts`)
  return existsSync(file) ? ((await import(file)) as { gateActions?: GateAction[] }).gateActions ?? [] : []
}

// One test per contract x example x check named in the contract's `gate` list (beta and stable contracts only).
for (const contract of listContracts().filter((c) => c.status !== 'planned')) {
  const dir = path.join(examplesDir, contract.id)
  const names = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.vue')).map((f) => f.slice(0, -4)) : []
  for (const name of names) {
    const example = `${contract.id}/${name}`
    test.describe(example, () => {
      for (const check of contract.gate) {
        test(`${example} ${check}`, async ({ page }) => {
          const shot = (theme: string) => path.join(outDir, `${contract.id}-${name}-${theme}.png`)
          switch (check) {
            case 'light':
            case 'dark':
              return checkTheme(page, example, check, shot(check))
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
