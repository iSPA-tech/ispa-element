import { expect, type Page } from '@playwright/test'

const field = (page: Page, name: string) => page.getByRole('combobox', { name, exact: true })

/** Scripted actions for the gate: OK moves from the start to the end, and a start after the end swaps. */
export const gateActions = [
  async (page: Page) => {
    await field(page, 'Opens at').click()
    await page.locator('[data-column="hour"] [data-value="19"]').click()
    await page.getByRole('button', { name: 'OK' }).click()
    await page.locator('[data-column="hour"] [data-value="9"]').click()
    await page.getByRole('button', { name: 'OK' }).click()
    await expect(page.getByTestId('hours')).toHaveText('09:30 to 19:30')
  },
  async (page: Page) => {
    const shift = field(page, 'Shift starts')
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
    await expect(page.getByTestId('shift')).toHaveText('06:00 to 14:00')
  },
]
