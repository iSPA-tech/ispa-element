import { expect, type Page } from '@playwright/test'
import { reviewed } from '../gate-review.ts'
import { gateActions as unported } from './basic.unported.ts'

/** Scripted actions for the gate: Next moves from the start to the end, OK saves, an end before the start is refused, and auto-swap swaps. */
const reviewedActions = [
  async (page: Page) => {
    await page.getByTestId('hours').click()
    await page.locator('[data-column="hour"] [data-value="19"]').click()
    await page.getByRole('button', { name: 'Next' }).click()
    await page.locator('[data-column="hour"] [data-value="9"]').click()
    await expect(page.getByText('The end is before the start')).toBeVisible()
    await expect(page.getByRole('button', { name: 'OK' })).toBeDisabled()
    await page.locator('[data-column="hour"] [data-value="20"]').click()
    await page.getByRole('button', { name: 'OK' }).click()
    await expect(page.getByTestId('hours-value')).toHaveText('Hours: 19:00 to 20:30')
  },
  async (page: Page) => {
    await page.getByTestId('swap').click()
    await page.locator('[data-column="hour"] [data-value="14"]').click()
    await page.getByRole('button', { name: 'Next' }).click()
    await page.locator('[data-column="hour"] [data-value="10"]').click()
    await page.getByRole('button', { name: 'OK' }).click()
    await expect(page.getByTestId('swap-value')).toHaveText('Break: 10:00 to 14:00')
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
    await page.getByRole('button', { name: 'Next' }).click()
    await page.locator('[data-column="hour"] [data-value="14"]').click()
    await page.getByRole('button', { name: 'OK' }).click()
    await expect(page.getByTestId('shift-value')).toHaveText('Shift: 06:00 to 14:00')
  },
]

export const gateActions = reviewed ? reviewedActions : unported
