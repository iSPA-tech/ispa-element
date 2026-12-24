import { expect, type Page } from '@playwright/test'

const HEIGHTS = { xs: 24, sm: 28, base: 32, md: 36, lg: 40 }

/** Scripted actions for the gate: step with the keyboard and the buttons, stop at the limits, and measure every size. */
export const gateActions = [
  async (page: Page) => {
    const quantity = page.getByTestId('quantity')
    await quantity.focus()
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Tab')
    await expect(page.getByTestId('quantity-value')).toHaveText('Quantity: 4')
    // The small buttons show under the pointer. They are for the mouse, so they do not take the focus.
    const field = page.locator('.ispa-input-number', { has: quantity })
    await quantity.focus()
    await field.hover()
    await field.locator('.ispa-input-number__control').first().click()
    await expect(page.getByTestId('quantity-value')).toHaveText('Quantity: 5')
    await expect(quantity).toBeFocused()
  },
  async (page: Page) => {
    const guests = page.getByTestId('guests')
    const field = page.locator('.ispa-input-number', { has: guests })
    for (let i = 0; i < 6; i++) await field.getByRole('button', { name: 'Increase' }).click()
    await expect(guests).toHaveValue('5')
    await field.getByRole('button', { name: 'Decrease' }).focus()
    await page.keyboard.press('Enter')
    await expect(guests).toHaveValue('4')
  },
  async (page: Page) => {
    for (const [size, height] of Object.entries(HEIGHTS)) {
      expect((await page.locator(`.ispa-input-number--${size}`, { has: page.getByLabel(`Size ${size}`) }).boundingBox())?.height, size).toBe(height)
    }
  },
]
