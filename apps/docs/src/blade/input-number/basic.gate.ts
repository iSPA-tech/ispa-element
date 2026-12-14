import { expect, type Page } from '@playwright/test'

const HEIGHTS = { xs: 24, sm: 28, base: 32, md: 36, lg: 40 }

/** Scripted actions for the gate: step with the keyboard, clamp on leaving, keep decimals, and measure every size. */
export const gateActions = [
  async (page: Page) => {
    const quantity = page.getByTestId('quantity')
    await quantity.focus()
    await page.keyboard.press('ArrowUp')
    await expect(page.getByTestId('quantity-value')).toHaveText('Quantity: 4')
    await quantity.fill('250')
    await page.keyboard.press('Tab')
    await expect(quantity).toHaveValue('10')
    await expect(page.getByTestId('quantity-value')).toHaveText('Quantity: 10')
  },
  async (page: Page) => {
    const ratio = page.getByTestId('ratio')
    await ratio.focus()
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowUp')
    await expect(ratio).toHaveValue('0.60')
  },
  async (page: Page) => {
    for (const [size, height] of Object.entries(HEIGHTS)) {
      expect((await page.locator(`[data-size-example="${size}"]`).boundingBox())?.height, size).toBe(height)
    }
  },
]
