import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: the line joins the dots and stops after the last item, and the dots carry the colours. */
export const gateActions = [
  async (page: Page) => {
    const plain = page.getByTestId('plain')
    const items = plain.locator('li')
    await expect(items).toHaveCount(3)
    // A line after every item but the last.
    await expect(plain.locator('.ispa-timeline-item__line:visible')).toHaveCount(2)
    // The line of an item reaches the next item's dot.
    const dot = (await items.nth(1).locator('.ispa-timeline-item__dot').boundingBox())!
    const line = (await items.nth(0).locator('.ispa-timeline-item__line').boundingBox())!
    expect(line.y + line.height).toBeGreaterThanOrEqual(dot.y - 1)
    // The dot is centred on the line.
    expect(Math.abs(dot.x + dot.width / 2 - (line.x + line.width / 2))).toBeLessThanOrEqual(1)
  },
  async (page: Page) => {
    const colors = await page.getByTestId('colored').locator('.ispa-timeline-item__dot').evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundColor))
    expect(new Set(colors).size).toBe(5)
    expect(colors[4]).toBe('rgb(124, 58, 237)')
  },
]
