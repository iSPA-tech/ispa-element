// Every screen, at 390 and 1440 pixels, in light and dark: no axe violation and no sideways scrolling of the page.
import AxeBuilder from '@axe-core/playwright'
import { expect } from '@playwright/test'
import { test } from './helpers'
import { OVERLAYS, SCREENS } from './screens'

/** `SHOTS=<folder>` also writes a screenshot of each. */
const shots = process.env.SHOTS

for (const width of [390, 1440]) {
  for (const theme of ['light', 'dark'] as const) {
    test.describe(`${width} ${theme}`, () => {
      test.use({ viewport: { width, height: width === 390 ? 844 : 900 }, contextOptions: { reducedMotion: 'reduce' } })
      for (const screen of [...SCREENS, ...OVERLAYS]) {
        test(screen.name, async ({ page }) => {
          await page.addInitScript((t) => localStorage.setItem('ispa.theme', t), theme)
          await page.goto(screen.path)
          await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
          await screen.ready(page)
          // The loaders of the page have answered.
          await expect(page.getByText(/^Loading( (books|readers|loans))?$/)).toHaveCount(0)
          await page.waitForTimeout(400)
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
          expect(overflow, 'sideways scroll of the page').toBeLessThanOrEqual(0)
          if (shots) {
            // A window as tall as the page, so that the fixed sidebar is whole in the picture.
            const size = page.viewportSize()!
            if (!OVERLAYS.includes(screen)) await page.setViewportSize({ width, height: Math.max(size.height, await page.evaluate(() => document.documentElement.scrollHeight)) })
            await page.screenshot({ path: `${shots}/${screen.name}-${width}-${theme}.png`, animations: 'disabled' })
            await page.setViewportSize(size)
          }
          const axe = new AxeBuilder({ page })
          const { violations } = await axe.analyze()
          // The open list of a select is drawn at the end of the page. The field, which is inside the main landmark, holds the focus
          // and names the list with `aria-controls`; axe has no such exception for its rule `region`.
          const region = violations.find((v) => v.id === 'region')
          if (region) region.nodes = region.nodes.filter((n) => !/listbox/.test(n.html))
          if (region && !region.nodes.length) violations.splice(violations.indexOf(region), 1)
          expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
        })
      }
    })
  }
}
