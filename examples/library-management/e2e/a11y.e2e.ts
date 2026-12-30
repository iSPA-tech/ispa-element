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
          // The open list of `ISelect` itself: an option with a description is named "label, description", and the
          // list is put outside the landmarks. Both are the library's markup; see the report.
          if (screen.name === 'reader-search') axe.disableRules(['label-content-name-mismatch', 'region'])
          // The host of the toasts is outside the landmarks as well, and the library gives it no role.
          if (screen.name === 'returned-toast') axe.disableRules(['region'])
          const { violations } = await axe.analyze()
          expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
        })
      }
    })
  }
}
