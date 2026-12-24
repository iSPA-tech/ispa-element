import { expect, type Page } from '@playwright/test'

const HEIGHTS = { xs: 24, sm: 28, base: 32, md: 36, lg: 40 }
const field = (page: Page, name: string) => page.getByRole('combobox', { name, exact: true })

/** Scripted actions for the gate: the columns by keyboard, steps, the 12 hour clock, and the footprint. */
export const gateActions = [
  async (page: Page) => {
    const opens = field(page, 'Opens at')
    await opens.focus()
    await page.keyboard.press('ArrowDown')
    await expect(page.locator('[data-column="hour"] [data-value="8"]')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await page.keyboard.press('ArrowRight')
    await expect(page.locator('[data-column="minute"] [data-value="30"]')).toBeFocused()
    // Tab goes on through the panel: Now, then OK.
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'OK' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('opens')).toHaveText('09:30')
    await expect(opens).toBeFocused()
    // Escape closes and keeps the value.
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('opens')).toHaveText('09:30')
  },
  // 15 minute steps from `step`, and an AM and PM column from the format.
  async (page: Page) => {
    await expect(field(page, 'Clock')).toHaveValue('3:00 PM')
    await field(page, 'Clock').click()
    await expect(page.locator('[data-column="minute"] [role="option"]')).toHaveText(['00', '15', '30', '45'])
    await expect(page.locator('[data-column="period"] [aria-selected="true"]')).toHaveText('PM')
    await page.locator('[data-column="hour"] [data-value="9"]').click()
    await page.locator('[data-column="period"] [data-value="AM"]').click()
    await page.getByRole('button', { name: 'OK' }).click()
    await expect(page.getByTestId('clock')).toHaveText('09:00')
  },
  async (page: Page) => {
    for (const [size, height] of Object.entries(HEIGHTS)) {
      const row = page.locator(`[data-row="${size}"]`)
      for (const part of ['ispa-picker', '.ispa-input', 'button']) expect((await row.locator(part).first().boundingBox())?.height, `${part} ${size}`).toBe(height)
    }
  },
]
