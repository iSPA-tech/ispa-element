import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { test } from '@playwright/test'
import { listContracts } from '@ispa-tech/element-contracts'
import {
  adapter, compiled, checkAxe, checkHostile, checkKeyboard, checkNarrow, checkNoConsoleErrors, checkReducedMotion, checkTheme, parity, preset, type GateAction,
} from './checks.ts'

const here = import.meta.dirname
// Vue examples are components of the docs app; Blade examples are rendered to static pages before the run
// (`pnpm gate:blade`); React examples are components of the page react.html (`pnpm gate:react`); plain HTML examples are the
// content of the page html.html (`pnpm gate:html`). All keep their scripted actions in `<name>.gate.ts` next to the example. The Svelte
// examples of the page svelte.html (`pnpm gate:svelte`) are the plain HTML ones once more, so they share those actions.
// The blocks for Shopify have a file of their own, shopify.spec.ts.
const [folder, extension] = { vue: ['examples', '.vue'], blade: ['blade', '.blade.php'], react: ['react', '.tsx'], html: ['html', '.html'], svelte: ['svelte', '.svelte'] }[adapter as Exclude<typeof adapter, 'shopify'>] as [string, string]
const examplesDir = path.resolve(here, '../../../apps/docs/src', folder)
const actionsDir = adapter === 'svelte' ? path.resolve(examplesDir, '../html') : examplesDir
// The compiled CSS comes from the recipes of Vue, so its parity run compares with the Vue pictures.
const baseline = compiled ? 'vue' : adapter
const outDir = path.resolve(here, preset === 'expressive' ? '../output/expressive' : '../output')
mkdirSync(outDir, { recursive: true })

async function loadActions(id: string, name: string): Promise<GateAction[]> {
  const file = path.join(actionsDir, id, `${name}.gate.ts`)
  return existsSync(file) ? ((await import(file)) as { gateActions?: GateAction[] }).gateActions ?? [] : []
}

/** An example that shows the time exports `gateClock` (anything `page.clock.setFixedTime` takes); the clock is frozen before the page loads. */
async function loadClock(id: string, name: string): Promise<string | number | undefined> {
  const file = path.join(actionsDir, id, `${name}.gate.ts`)
  return existsSync(file) ? ((await import(file)) as { gateClock?: string | number }).gateClock : undefined
}

// One test per contract x example x check named in the contract's `gate` list (beta and stable contracts only).
for (const contract of listContracts().filter((c) => c.status !== 'planned')) {
  const dir = path.join(examplesDir, contract.id)
  const names = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(extension)).map((f) => f.slice(0, -extension.length)) : []
  // The `hostile` check looks at what an example marks. A panel is marked in an example of its own that shows it open. Svelte writes the markup
  // of the plain HTML examples (its own tests compare the two), which have the marks.
  const marked = compiled && adapter !== 'svelte' ? names.filter((name) => readFileSync(path.join(dir, `${name}${extension}`), 'utf8').includes('data-gate-target')) : []
  if (names.length && compiled && adapter !== 'svelte' && !marked.length) throw new Error(`no ${adapter} example of ${contract.id} marks a [data-gate-target]`)
  for (const name of names) {
    // An example that Vue does not have is not compared with a Vue picture.
    if (compiled && parity && !existsSync(path.join(examplesDir, '../examples', contract.id, `${name}.vue`))) continue
    const example = `${contract.id}/${name}`
    test.describe(example, () => {
      test.beforeEach(async ({ page }) => {
        const clock = await loadClock(contract.id, name)
        if (clock !== undefined) await page.clock.setFixedTime(clock)
      })
      for (const check of contract.gate) {
        test(`${example} ${check}`, async ({ page }) => {
          const shot = (theme: string) => path.join(outDir, `${adapter === 'vue' ? '' : `${adapter}-`}${contract.id}-${name}-${theme}.png`)
          switch (check) {
            case 'light':
            case 'dark':
              return checkTheme(page, example, check, shot(check), `${baseline}-${contract.id}-${name}-${check}.png`)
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
      if (marked.includes(name) && !parity) {
        test(`${example} hostile`, async ({ page }) => {
          await checkHostile(page, example, 'light')
          await checkHostile(page, example, 'dark')
        })
      }
    })
  }
}
