// The gate actions from before the December 2026 design review, for the packages that do not have its behaviour yet: see ../gate-review.ts.
import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: OK moves from the start to the end, and a start after the end swaps. */
export const gateActions = [
  async (page: Page) => {
    await page.getByTestId('hours').click()
    await page.locator('[data-column="hour"] [data-value="19"]').click()
    await page.getByRole('button', { name: 'OK' }).click()
    await page.locator('[data-column="hour"] [data-value="9"]').click()
    await page.getByRole('button', { name: 'OK' }).click()
    await expect(page.getByTestId('hours-value')).toHaveText('Hours: 09:30 to 19:00')
  },
  async (page: Page) => {
    const shift = page.getByTestId('shift')
    await shift.focus()
    await page.keyboard.press('ArrowDown')
    await expect(page.locator('[data-column="hour"] [data-value="0"]')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(shift).toBeFocused()
    await shift.click()
    await page.locator('[data-column="hour"] [data-value="6"]').click()
    await page.getByRole('button', { name: 'OK' }).click()
    await page.locator('[data-column="hour"] [data-value="14"]').click()
    await page.getByRole('button', { name: 'OK' }).click()
    await expect(page.getByTestId('shift-value')).toHaveText('Shift: 06:00 to 14:00')
  },
]
