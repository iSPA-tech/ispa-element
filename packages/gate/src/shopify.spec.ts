import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { test } from '@playwright/test'
import { checkAxe, checkHostile, checkKeyboard, checkNarrow, checkNoConsoleErrors, checkReducedMotion, checkTheme, type GateAction } from './checks.ts'

// The blocks for Shopify, each in the cases of its tests: pages of a made-up store that `packages/shopify/scripts/pages.ts` has written. The
// actions of a case stand in `packages/shopify/test/cases/<block>.gate.ts`.
const here = import.meta.dirname
const pages = path.resolve(here, '../../../apps/docs/public/shopify')
const cases = path.resolve(here, '../../shopify/test/cases')
const outDir = path.resolve(here, '../output')
mkdirSync(outDir, { recursive: true })

type Actions = { gateActions?: Record<string, GateAction[]>; gateClock?: string }
for (const block of readdirSync(pages).filter((name) => name !== 'assets')) {
  const file = path.join(cases, `${block}.gate.ts`)
  const own = async (): Promise<Actions> => (existsSync(file) ? ((await import(file)) as Actions) : {})
  for (const name of readdirSync(path.join(pages, block)).map((page) => page.replace('.html', ''))) {
    const example = `${block}/${name}`
    const actions = async () => (await own()).gateActions?.[name] ?? []
    test.describe(example, () => {
      test.beforeEach(async ({ page }) => {
        const { gateClock } = await own()
        if (gateClock) await page.clock.setFixedTime(gateClock)
      })
      for (const theme of ['light', 'dark'] as const)
        test(`${example} ${theme}`, ({ page }) => checkTheme(page, example, theme, path.join(outDir, `shopify-${block}-${name}-${theme}.png`), `shopify-${block}-${name}-${theme}.png`))
      test(`${example} 375px`, ({ page }) => checkNarrow(page, example))
      test(`${example} keyboard`, ({ page }) => checkKeyboard(page, example))
      test(`${example} reduced-motion`, async ({ page }) => checkReducedMotion(page, example, await actions()))
      test(`${example} no-console-errors`, async ({ page }) => checkNoConsoleErrors(page, example, await actions()))
      test(`${example} axe`, async ({ page }) => {
        await checkAxe(page, example, 'light')
        await checkAxe(page, example, 'dark')
      })
      test(`${example} another theme`, async ({ page }) => {
        // The headings and the texts of the merchant are the theme's to draw.
        await page.addInitScript(() =>
          addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: '.ispa-store__title, .ispa-store__rte { display: none !important }' }))),
        )
        await checkHostile(page, example, 'light')
      })
    })
  }
}
