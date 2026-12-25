import { expect, type Page } from '@playwright/test'

const HEIGHTS = { xs: 24, sm: 28, base: 32, md: 36, lg: 40 }

/** Scripted actions for the gate: type and clear, show the password, search, and measure every size. */
export const gateActions = [
  async (page: Page) => {
    const name = page.getByTestId('name')
    await name.fill('Trần Thị Bình')
    await expect(page.locator('.ispa-input__count').first()).toHaveText('13 / 60')
    const clear = page.locator('.ispa-input__clear').first()
    await clear.click()
    await expect(name).toHaveValue('')
    await expect(name).toBeFocused()
    await expect(clear).toBeHidden()
    await expect(page.locator('.ispa-input__count').first()).toHaveText('0 / 60')
  },
  async (page: Page) => {
    const password = page.getByTestId('password')
    await expect(password).toHaveAttribute('type', 'password')
    await page.getByRole('button', { name: 'Show password' }).click()
    await expect(password).toHaveAttribute('type', 'text')
    await expect(password).toBeFocused()
  },
  async (page: Page) => {
    await page.getByTestId('search').fill('giáo xứ')
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('searched')).toHaveText('Searched: giáo xứ')
  },
  // Each size has the height of the contract, and an input is as tall as the button beside it.
  async (page: Page) => {
    for (const [size, height] of Object.entries(HEIGHTS)) {
      const row = page.locator(`[data-row="${size}"]`)
      const input = await row.locator('.ispa-input').boundingBox()
      const button = await row.getByRole('button', { name: 'Save' }).boundingBox()
      expect(input?.height, `input ${size}`).toBe(height)
      expect(input?.width, `input ${size} width`).toBe(160)
      expect(button?.height, `button ${size}`).toBe(height)
    }
  },
]
