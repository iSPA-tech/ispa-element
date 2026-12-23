import { expect, type Page } from '@playwright/test'

const HEIGHTS = { xs: 24, sm: 28, base: 32, md: 36, lg: 40 }

/** Scripted actions for the gate: the columns by keyboard, steps, the 12 hour clock, and footprint. */
export const gateActions = [
  async (page: Page) => {
    const opens = page.getByTestId('opens')
    await opens.focus()
    await page.keyboard.press('ArrowDown')
    await expect(page.locator('[data-column="hour"] [data-value="8"]:visible')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await page.keyboard.press('ArrowRight')
    await expect(page.locator('[data-column="minute"] [data-value="30"]:visible')).toBeFocused()
    // Tab goes on through the panel: Now, then OK.
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'OK' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('opens-value')).toHaveText('Opens: 09:30')
    await expect(opens).toBeFocused()
    // Esc closes and keeps the value.
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('opens-value')).toHaveText('Opens: 09:30')
  },
  // 15 minute steps, and an AM and PM column on the 12 hour clock.
  async (page: Page) => {
    await page.getByTestId('clock').click()
    await expect(page.locator('[data-column="minute"] [role="option"]:visible')).toHaveText(['00', '15', '30', '45'])
    await expect(page.locator('[data-column="period"] [aria-selected="true"]:visible')).toHaveText('PM')
    await page.locator('[data-column="hour"] [data-value="9"]:visible').click()
    await page.locator('[data-column="period"] [data-value="AM"]:visible').click()
    await page.getByRole('button', { name: 'OK' }).click()
    await expect(page.getByTestId('clock-value')).toHaveText('Clock: 09:00')
  },
  async (page: Page) => {
    for (const [size, height] of Object.entries(HEIGHTS)) {
      const row = page.locator(`[data-row="${size}"]`)
      expect((await row.locator('.i-picker').boundingBox())?.height, `picker ${size}`).toBe(height)
      expect((await row.locator('.i-input').boundingBox())?.height, `input ${size}`).toBe(height)
    }
  },
]
