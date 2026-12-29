import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

export type GateAction = (page: Page) => Promise<void>

const ADAPTERS = ['vue', 'blade', 'react', 'html', 'svelte', 'shopify'] as const
export type Adapter = (typeof ADAPTERS)[number]
/** Which examples the run checks: the Vue ones in the docs app, the Blade ones rendered to static pages, the React ones, the plain HTML ones, the Svelte ones, or the blocks for Shopify. */
export const adapter: Adapter = ADAPTERS.find((name) => name === process.env.GATE_ADAPTER) ?? 'vue'
/** React, plain HTML and Svelte use the compiled CSS, from the recipes that Vue reads too. */
export const compiled = adapter === 'react' || adapter === 'html' || adapter === 'svelte'

/**
 * GATE_PRESET=expressive runs every check with data-motion="expressive" and data-look="expressive" on <html>
 * (the expressive layer on, set by the docs pages from the URL). Screenshots then go to output/expressive/.
 */
export const preset: 'calm' | 'expressive' = process.env.GATE_PRESET === 'expressive' ? 'expressive' : 'calm'

/**
 * GATE_PARITY=1 turns the light and dark checks into a pixel comparison with a baseline taken before the layer
 * existed (snapshots in .tmp/gate-parity/, written by `--update-snapshots`). Zero differing pixels are allowed. The
 * threshold is per pixel: 0.02 sees a pale line, which the default of 0.2 takes for white, and leaves out the rounding of one
 * colour level at a rounded corner.
 */
export const parity = process.env.GATE_PARITY === '1'

const look = preset === 'expressive' ? '&look=expressive' : ''

const pages: Record<Adapter, (example: string) => string> = {
  vue: (example) => `/?example=${example}&`,
  blade: (example) => `/blade/${example}.html?`,
  react: (example) => `/react.html?example=${example}&`,
  html: (example) => `/html.html?example=${example}&`,
  svelte: (example) => `/svelte.html?example=${example}&`,
  shopify: (example) => `/shopify/${example}.html?`,
}

/** `hostile` is for the compiled CSS only: the example on a page without Tailwind, under the base styles of a host theme. */
export const exampleUrl = (example: string, theme: 'light' | 'dark' = 'light', hostile = false) =>
  `${pages[adapter](example)}theme=${theme}&motion=${preset}${look}&dir=ltr${hostile ? '&hostile=1' : ''}`

/** Open an example and wait for its root to have content. Collects console errors and page errors. */
export async function openExample(page: Page, example: string, theme: 'light' | 'dark' = 'light', hostile = false) {
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(`console.error: ${m.text()}`))
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  await page.goto(exampleUrl(example, theme, hostile))
  await expect(page.locator('[data-example-root] > *').first()).toBeAttached()
  // Charts draw after their library loads (a dynamic import), so every check waits for each chart host to have
  // content. Without this, a check could pass on an empty chart.
  await page.waitForFunction(() => [...document.querySelectorAll('.i-chart')].every((el) => el.childElementCount > 0), null, {
    timeout: 10_000,
  })
  // A Svelte component loads the script of its tag once it is on the page: before that the tag has no tab stops and no roles.
  if (adapter === 'svelte') await page.waitForFunction(() => !document.querySelector('[data-example-root] :not(:defined)'), null, { timeout: 10_000 })
  return errors
}

/**
 * Wait until every finite animation and transition has finished, so a check sees the settled page.
 * Endless animations (a spinner) are left running: they never settle.
 */
export async function settle(page: Page) {
  await page.waitForFunction(
    () => document.getAnimations().every((a) => a.playState === 'finished' || a.effect?.getComputedTiming().iterations === Infinity),
    null,
    { polling: 'raf', timeout: 5_000 },
  )
}

/** light / dark: page loads, root has content, screenshot of the settled page saved. */
export async function checkTheme(page: Page, example: string, theme: 'light' | 'dark', outFile: string, snapshotName: string) {
  await openExample(page, example, theme)
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
  expect(await page.locator('[data-example-root]').innerHTML()).not.toBe('')
  // The screenshot is evidence, so it shows the settled page: CSS animations finished, and charts (which
  // animate with the library's own timers, invisible to getAnimations) given time to draw.
  await settle(page)
  if (await page.locator('.i-chart').count()) await page.waitForTimeout(900)
  if (parity) {
    await expect(page).toHaveScreenshot(snapshotName, { fullPage: true, maxDiffPixels: 0, threshold: 0.02 })
    return
  }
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
  const count = await page.evaluate(() => {
    const focusable = document.querySelectorAll<HTMLElement>(
      '[data-example-root] :is(a[href],button,input,select,textarea,summary,[tabindex]):not([tabindex="-1"]):not([disabled])',
    )
    // Native radio buttons that share a name are one tab stop, whatever their number.
    const radioGroups = new Set<string>()
    let stops = 0
    for (const el of focusable) {
      // Content inside an inert block (behind a loading overlay) is out of the tab order.
      if (el.closest('[inert]')) continue
      // The content of a closed <details> is not focusable (its summary is, and is the only stop it adds).
      if (el.tagName !== 'SUMMARY' && el.closest('details:not([open])')) continue
      // A hidden input (a CSRF token, one value of a custom control) and anything not rendered (`hidden`) is not a tab stop.
      if ((el instanceof HTMLInputElement && el.type === 'hidden') || el.getClientRects().length === 0) continue
      const name = el instanceof HTMLInputElement && el.type === 'radio' ? el.name : ''
      if (name && radioGroups.has(name)) continue
      if (name) radioGroups.add(name)
      stops++
    }
    return stops
  })
  // An open dialog has the focus on its first stop already.
  const inFirst = await page.evaluate(() => document.activeElement !== document.body && document.querySelector('[data-example-root]')!.contains(document.activeElement))
  for (let i = 0; i < count; i++) {
    if (i > 0 || !inFirst) await page.keyboard.press('Tab')
    const result = await page.evaluate(() => {
      const el = document.activeElement
      const root = document.querySelector('[data-example-root]')
      if (!el || !root || !root.contains(el)) return { inside: false, visible: false, label: String(el?.tagName) }
      // A text field draws its focus ring on the box around the input (prefix, suffix and buttons sit inside
      // it): the box is marked with data-focus-ring, and the indicator is looked for there.
      // A composite item (a tree item that holds its children) draws the ring on its own row: `:scope > [data-focus-ring]`.
      const s = getComputedStyle(el.closest('[data-focus-ring], .ispa-input__field, .ispa-input-number__field, .ispa-select__field, .ispa-textarea__field, .ispa-picker__field') ?? el.querySelector(':scope > [data-focus-ring]') ?? el)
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

/**
 * reduced-motion: after every scripted action, nothing may really animate.
 *
 * Judged by each animation's own timing, not by a wall-clock budget (a busy headless browser makes any fixed wait
 * flaky): two frames after the action, every animation still running must have an active duration of at most 1ms
 * (the tokens clamp gives 0.01ms) or zero iterations, and none may repeat forever. Then all must reach the
 * finished state within 1s, so a long delay cannot hide motion either.
 */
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
    const moving = await page.evaluate(async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      const found: string[] = []
      for (const a of document.getAnimations()) {
        if (a.playState === 'finished') continue
        const timing = a.effect?.getComputedTiming()
        const active = Number(timing?.activeDuration ?? 0)
        const iterations = Number(timing?.iterations ?? 1)
        if (iterations !== Infinity && (active <= 1 || iterations === 0)) continue
        const target = (a.effect as KeyframeEffect | null)?.target
        const what = (a as CSSTransition).transitionProperty ?? (a as CSSAnimation).animationName ?? a.constructor.name
        const where = target ? `${target.tagName.toLowerCase()}.${String(target.getAttribute('class') ?? '').split(' ')[0]}` : '?'
        found.push(`${what} on ${where}: ${iterations === Infinity ? 'repeats forever' : `${active}ms`}`)
      }
      return found
    })
    expect(moving, `real motion after action ${i + 1} under reduced motion`).toEqual([])
    await page
      .waitForFunction(() => document.getAnimations().every((a) => a.playState === 'finished'), null, {
        polling: 'raf',
        timeout: 1_000,
      })
      .catch(() => {
        throw new Error(`animations not finished 1s after action ${i + 1} under reduced motion`)
      })
  }
}

/** axe: no serious or critical violations. */
export async function checkAxe(page: Page, example: string, theme: 'light' | 'dark') {
  await openExample(page, example, theme)
  // Entry animations (a fade-in) pass through low-contrast frames; axe judges the settled page.
  await settle(page)
  const { violations } = await new AxeBuilder({ page }).analyze()
  const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  // The first elements at fault are named, so a failure says where to look.
  const where = (v: (typeof bad)[number]) => v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join('; ')
  expect(bad.map((v) => `${v.id} (${v.impact}): ${v.help} [${where(v)}]`), `axe violations (${theme})`).toEqual([])
}

/** no-console-errors: zero console errors and page errors while loading and running the actions. */
export async function checkNoConsoleErrors(page: Page, example: string, actions: GateAction[]) {
  const errors = await openExample(page, example)
  for (const action of actions) await action(page)
  await page.waitForTimeout(50)
  expect(errors).toEqual([])
}

/**
 * hostile: a component with compiled CSS looks the same on a page that has no Tailwind and no reset, under a host theme that
 * styles bare elements. Every `[data-gate-target]` is laid out on a fixed grid on both pages, so only its own look can
 * differ and not its place, and the two pictures must be equal pixel for pixel. What the example puts inside a container is
 * the page's own markup, styled with utilities the host page does not have, so it is replaced by plain text.
 */
export async function checkHostile(page: Page, example: string, theme: 'light' | 'dark') {
  // The family is inherited by design, so it is the one thing both pages are given alike. They have it before anything is drawn: a new
  // family on a page that is drawn already repaints only the boxes of its texts, and the edge of such a box leaves other pixels in what
  // lies over it (the focus ring of a close button). Whether that happens depends on how far an opening animation has got.
  await page.addInitScript(() => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync('body { font-family: sans-serif !important }')
    document.adoptedStyleSheets = [sheet]
  })
  const picture = async (hostile: boolean) => {
    await openExample(page, example, theme, hostile)
    const sizes = await page.evaluate(async () => {
      const targets = [...document.querySelectorAll<HTMLElement>('[data-gate-target]')]
      for (const target of targets) for (const content of target.querySelectorAll('[data-part="content"]')) content.textContent = 'Content of the page'
      document.body.style.visibility = 'hidden'
      document.documentElement.style.background = 'none'
      for (const el of targets) el.style.cssText += ';visibility:visible;position:fixed;margin:0;left:0;top:0'
      // A panel beside its trigger goes back to its place (`anchorTo`) when a style below gives it another size. Here it stays where it is put.
      for (const el of targets) el.style.setProperty = () => {}
      // Out of the flow, an element is as wide as its content: a picture that is still on its way has no width yet.
      for (const image of targets.flatMap((el) => [...el.querySelectorAll('img')])) {
        image.loading = 'eager'
        if (!image.complete) await new Promise((done) => ['load', 'error'].forEach((name) => image.addEventListener(name, done, { once: true })))
      }
      // A QR code on a page for Shopify is drawn by a script that loads when the code comes near the screen.
      for (const code of targets.flatMap((el) => [...el.querySelectorAll('ispa-qr-code[data-script]')])) while (!code.querySelector('svg')) await new Promise(requestAnimationFrame)
      const sizes = targets.map((el) => [el.offsetWidth, el.offsetHeight])
      let [x, y, row] = [16, 16, 0]
      targets.forEach((el, i) => {
        const [width, height] = sizes[i] as [number, number]
        if (x > 16 && x + width > innerWidth - 16) [x, y, row] = [16, y + row + 16, 0]
        Object.assign(el.style, { left: `${x}px`, top: `${y}px` })
        x += width + 16
        row = Math.max(row, height)
      })
      if (y + row > innerHeight) throw new Error('the [data-gate-target] elements do not fit in one picture')
      return sizes
    })
    await settle(page)
    return { sizes, image: await page.screenshot() }
  }
  const normal = await picture(false)
  expect(normal.sizes.length, 'the example marks no [data-gate-target]').toBeGreaterThan(0)
  const hostile = await picture(true)
  expect(hostile.sizes, `sizes under a host theme (${theme})`).toEqual(normal.sizes)
  expect(hostile.image.equals(normal.image), `the picture under a host theme differs (${theme})`).toBe(true)
}
