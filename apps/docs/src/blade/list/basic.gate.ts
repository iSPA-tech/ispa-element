import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: the lines between items, the layouts, and the empty list. */
export const gateActions = [
  async (page: Page) => {
    const items = page.getByTestId('answers').locator('> li')
    await expect(items).toHaveCount(3)
    const borders = await items.evaluateAll((els) => els.map((el) => getComputedStyle(el).borderBottomWidth))
    expect(borders).toEqual(['1px', '1px', '0px']) // a line between items, none after the last
    // Vertical: the actions sit under the content.
    const first = items.first()
    const content = (await first.locator('[data-part="content"]').boundingBox())!
    const actions = (await first.locator('[data-part="actions"]').boundingBox())!
    expect(actions.y).toBeGreaterThanOrEqual(content.y + content.height - 1)
  },
  async (page: Page) => {
    const items = page.getByTestId('people').locator('> li')
    const borders = await items.evaluateAll((els) => els.map((el) => getComputedStyle(el).borderBottomWidth))
    expect(borders).toEqual(['0px', '0px'])
    // Horizontal: the extra block is on the same row as the content, at the end.
    const content = (await items.first().locator('[data-part="content"]').boundingBox())!
    const extra = (await items.first().locator('[data-part="extra"]').boundingBox())!
    expect(Math.abs(extra.y - content.y)).toBeLessThanOrEqual(content.height)
    expect(extra.x).toBeGreaterThan(content.x)
  },
  async (page: Page) => {
    await expect(page.getByTestId('empty')).toHaveText('No data')
  },
]
