// Every screen and state at 390 and 1440 pixels, and the ones with the most colour also in dark: no axe violation and no sideways
// scrolling of the page. It runs against the built application under a sub path and the strict content policy. `ALL=1` does all in dark.
import AxeBuilder from '@axe-core/playwright'
import { expect } from '@playwright/test'
import { test } from './helpers'
import { OVERLAYS, SCREENS } from './screens'

/** `SHOTS=<folder>` also writes a screenshot of each. */
const shots = process.env.SHOTS
const DARK = ['overview', 'tasks', 'board', 'project', 'projects', 'task-dialog-errors', 'date-open', 'moved-toast', 'delete-project-question']

for (const width of [390, 1440]) {
  for (const theme of ['light', 'dark'] as const) {
    test.describe(`${width} ${theme}`, () => {
      test.use({ viewport: { width, height: width === 390 ? 844 : 900 }, contextOptions: { reducedMotion: 'reduce' } })
      for (const screen of [...SCREENS, ...OVERLAYS].filter(({ name }) => theme === 'light' || process.env.ALL || DARK.includes(name))) {
        test(screen.name, async ({ page }) => {
          await page.addInitScript((t) => localStorage.setItem('ispa.theme', t), theme)
          await page.goto(`.${screen.path}`)
          await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
          await screen.ready(page)
          // The loaders of the page have answered.
          await expect(page.getByText(/^Loading( (tasks|projects))?$/)).toHaveCount(0)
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
          // A gap of the library, reported: the month and the year in the head of the calendar are buttons whose name ("Choose a month")
          // does not hold the text they show. The texts that a page can replace do not know the month, so it cannot be mended here.
          const name = violations.find((v) => v.id === 'label-content-name-mismatch')
          if (name) name.nodes = name.nodes.filter((n) => !/aria-label="Choose a (month|year)"/.test(n.html))
          if (name && !name.nodes.length) violations.splice(violations.indexOf(name), 1)
          expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
        })
      }
    })
  }
}
