// The actions of the Vue example, with the class names of the compiled CSS.
import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: the size of every avatar, and the fallback after a picture fails. */
export const gateActions = [
  async (page: Page) => {
    const sizes = page.getByTestId('sizes').locator('.ispa-avatar')
    const widths = await sizes.evaluateAll((els) => els.map((el) => [el.getBoundingClientRect().width, el.getBoundingClientRect().height]))
    expect(widths).toEqual([[24, 24], [32, 32], [40, 40], [72, 72]])
  },
  async (page: Page) => {
    const fallbacks = page.getByTestId('fallbacks').locator('.ispa-avatar')
    // The broken picture gave way to its slot.
    await expect(fallbacks.nth(1).locator('img')).toHaveCount(0)
    await expect(fallbacks.nth(1)).toHaveText('BP')
    await expect(fallbacks.nth(1).getByRole('img', { name: 'Broken picture' })).toBeVisible()
    await expect(fallbacks.nth(2).locator('svg')).toBeVisible()
    const square = (await fallbacks.nth(3).boundingBox())!
    expect([square.width, square.height]).toEqual([48, 48])
  },
]
