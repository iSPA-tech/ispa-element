import { expect, type Page } from '@playwright/test'

const HEIGHTS: Record<string, number> = { xs: 24, sm: 28, md: 36, lg: 40 }

/** Every button with an icon alone is as wide as it is high, at the height of its size, with its icon in the middle; one with text is a pill. */
export const gateActions = [
  async (page: Page) => {
    // The buttons have a transition on everything, so the stylesheet that arrives animates the corners too.
    await page.locator('[data-circles]').first().evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).filter((one) => one instanceof CSSTransition).map((one) => one.finished)))
    const buttons = await page.locator('[data-circles] :is(button, a)').evaluateAll((all) =>
      all.map((el) => {
        const box = el.getBoundingClientRect()
        const mark = [...el.children].find((child) => child.getBoundingClientRect().width > 0)!.getBoundingClientRect()
        return {
          name: el.getAttribute('aria-label')!, width: box.width, height: box.height, round: parseFloat(getComputedStyle(el).borderTopLeftRadius) >= box.height / 2,
          middleX: Math.abs(mark.x + mark.width / 2 - box.x - box.width / 2) < 1, middleY: Math.abs(mark.y + mark.height / 2 - box.y - box.height / 2) < 1,
        }
      }),
    )
    expect(buttons).toHaveLength(17)
    for (const { name, ...drawn } of buttons) {
      const side = HEIGHTS[name.split(' ')[1]!] ?? 32
      expect(drawn, name).toEqual({ width: side, height: side, round: true, middleX: true, middleY: true })
    }
    const pill = (await page.locator('[data-pills] button').boundingBox())!
    expect(pill.height).toBe(32)
    expect(pill.width).toBeGreaterThan(70)
  },
]
