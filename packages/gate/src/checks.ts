import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

export type GateAction = (page: Page) => Promise<void>

export const exampleUrl = (example: string, theme: 'light' | 'dark' = 'light') =>
  `/?example=${example}&theme=${theme}&motion=calm&dir=ltr`

/** Open an example and wait for its root to have content. Collects console errors and page errors. */
export async function openExample(page: Page, example: string, theme: 'light' | 'dark' = 'light') {
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(`console.error: ${m.text()}`))
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  await page.goto(exampleUrl(example, theme))
  await expect(page.locator('[data-example-root] > *').first()).toBeAttached()
  // Charts draw after their library loads (a dynamic import), so every check waits for each chart host to have
  // content. Without this, a check could pass on an empty chart.
  await page.waitForFunction(() => [...document.querySelectorAll('.i-chart')].every((el) => el.childElementCount > 0), null, {
    timeout: 10_000,
  })
  return errors
}

/** light / dark: page loads, root has content, screenshot saved. */
export async function checkTheme(page: Page, example: string, theme: 'light' | 'dark', outFile: string) {
  await openExample(page, example, theme)
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
  expect(await page.locator('[data-example-root]').innerHTML()).not.toBe('')
  // Charts animate in with the library's own timers; the screenshot is evidence, so it waits for the final frame.
  if (await page.locator('.i-chart').count()) await page.waitForTimeout(900)
  await page.screenshot({ path: outFile, fullPage: true })
}

/** 375px: no horizontal overflow at 375x812. */
export async function checkNarrow(page: Page, example: string) {
  await page.setViewportSize({ width: 375, height: 812 })
  await openExample(page, example)
  const width = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(width, `scrollWidth ${width} exceeds 375`).toBeLessThanOrEqual(375)
}

/** keyboard: Tab through the example; every focused element is inside the root and shows a focus indicator. */
export async function checkKeyboard(page: Page, example: string) {
  await openExample(page, example)
  const count = await page.evaluate(
    () =>
      document.querySelectorAll(
        '[data-example-root] :is(a[href],button,input,select,textarea,summary,[tabindex]):not([tabindex="-1"]):not([disabled])',
      ).length,
  )
  for (let i = 0; i < count; i++) {
    await page.keyboard.press('Tab')
    const result = await page.evaluate(() => {
      const el = document.activeElement
      const root = document.querySelector('[data-example-root]')
      if (!el || !root || !root.contains(el)) return { inside: false, visible: false, label: String(el?.tagName) }
      const s = getComputedStyle(el)
      return {
        inside: true,
        visible: (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none',
        label: el.tagName.toLowerCase(),
      }
    })
    expect(result.inside, `focus ${i + 1} left the example root (${result.label})`).toBe(true)
    expect(result.visible, `focused <${result.label}> has no outline or box-shadow`).toBe(true)
  }
}

/** reduced-motion: after every scripted action all animations are finished within 50ms. */
export async function checkReducedMotion(page: Page, example: string, actions: GateAction[]) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openExample(page, example)
  // Baseline: let page-load transitions end before the first action. The tokens clamp gives every element a
  // 0.01ms transition, so the stylesheet arriving (tab-size 8 -> 4 on <html>) starts one per element, each a
  // frame after its parent, and headless Chromium only produces frames on demand. Polling on rAF drives them.
  // An example that animates forever on load fails here.
  await page
    .waitForFunction(() => document.getAnimations().every((a) => a.playState === 'finished'), null, {
      polling: 'raf',
      timeout: 5_000,
    })
    .catch(() => {
      throw new Error('animations still running 5s after load under reduced motion')
    })
  for (const [i, action] of actions.entries()) {
    await action(page)
    await page.waitForTimeout(50)
    const running = await page.evaluate(() =>
      document.getAnimations().filter((a) => a.playState !== 'finished').map((a) => `${a.constructor.name}:${a.playState}`),
    )
    expect(running, `animations still running after action ${i + 1}`).toEqual([])
  }
}

/** axe: no serious or critical violations. */
export async function checkAxe(page: Page, example: string, theme: 'light' | 'dark') {
  await openExample(page, example, theme)
  const { violations } = await new AxeBuilder({ page }).analyze()
  const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  expect(bad.map((v) => `${v.id} (${v.impact}): ${v.help}`), `axe violations (${theme})`).toEqual([])
}

/** no-console-errors: zero console errors and page errors while loading and running the actions. */
export async function checkNoConsoleErrors(page: Page, example: string, actions: GateAction[]) {
  const errors = await openExample(page, example)
  for (const action of actions) await action(page)
  await page.waitForTimeout(50)
  expect(errors).toEqual([])
}
