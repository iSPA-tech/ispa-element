import { expect, type Locator, type Page } from '@playwright/test'

const statuses = (steps: Locator) => steps.evaluateAll((els) => els.map((el) => /ispa-step--(finish|process|wait|error)/.exec(el.className)?.[1]))

/** Scripted actions for the gate: the status of each step, the layout across and stacked, and moving on. */
export const gateActions = [
  async (page: Page) => {
    const wide = page.getByTestId('wide').locator('li')
    expect(await statuses(wide)).toEqual(['finish', 'process', 'wait', 'wait', 'wait'])
    await expect(wide.nth(1)).toHaveAttribute('aria-current', 'step')
    await page.getByTestId('next').click()
    await page.getByTestId('next').click()
    expect(await statuses(wide)).toEqual(['finish', 'finish', 'finish', 'process', 'wait'])
    await page.getByTestId('back').click()
    await expect(wide.nth(2)).toHaveAttribute('aria-current', 'step')
  },
  // Across: the icons are on one row. Stacked: they are in one column, in order, and nothing sticks out.
  async (page: Page) => {
    const view = page.viewportSize()!.width
    const narrowSteps = page.getByTestId('narrow').locator('.ispa-step__icon')
    const boxes = await narrowSteps.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()))
    expect(new Set(boxes.map((b) => Math.round(b.x))).size).toBe(1)
    expect(boxes[1]!.y).toBeGreaterThan(boxes[0]!.y + boxes[0]!.height)
    expect(boxes[2]!.y).toBeGreaterThan(boxes[1]!.y + boxes[1]!.height)
    const wide = await page.getByTestId('detail').locator('.ispa-step__icon').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()))
    if (view >= 760) expect(new Set(wide.map((b) => Math.round(b.y))).size).toBe(1)
    else expect(new Set(wide.map((b) => Math.round(b.x))).size).toBe(1)
    const right = await page.locator('[data-example-root]').evaluate((el) => el.scrollWidth)
    expect(right).toBeLessThanOrEqual(view)
  },
  async (page: Page) => {
    const detail = page.getByTestId('detail').locator('li')
    expect(await statuses(detail)).toEqual(['finish', 'error', 'wait'])
    await expect(detail.nth(1).locator('.ispa-step__status')).toHaveText('Error')
    await expect(detail.nth(0).locator('.ispa-step__status')).toHaveText('Completed')
    // The two sizes: 32px icons, 24px small.
    expect((await page.getByTestId('detail').locator('.ispa-step__icon').first().boundingBox())!.width).toBe(32)
    expect((await page.getByTestId('wide').locator('.ispa-step__icon').first().boundingBox())!.width).toBe(24)
  },
]
