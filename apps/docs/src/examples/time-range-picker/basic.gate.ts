import { expect, type Page } from '@playwright/test'
import { reviewed } from '../gate-review.ts'
import { gateActions as unported } from './basic.unported.ts'

/** Scripted actions for the gate: Next moves from the start to the end, OK saves, and a start after the end swaps. */
const reviewedActions = [
  async (page: Page) => {
    await page.getByTestId('hours').click()
    await page.locator('[data-column="hour"] [data-value="19"]').click()
    await page.getByRole('button', { name: 'Next' }).click()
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
    await page.getByRole('button', { name: 'Next' }).click()
    await page.locator('[data-column="hour"] [data-value="14"]').click()
    await page.getByRole('button', { name: 'OK' }).click()
    await expect(page.getByTestId('shift-value')).toHaveText('Shift: 06:00 to 14:00')
  },
]

export const gateActions = reviewed ? reviewedActions : unported
