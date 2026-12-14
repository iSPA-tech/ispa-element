import { expect, type Page } from '@playwright/test'

const cell = (page: Page, iso: string) => page.locator(`[role="gridcell"][data-date="${iso}"]`)

/** Scripted actions for the gate: start before end, the range between, strings, and the keyboard. */
export const gateActions = [
  // The later day first: the two swap, so the start is never after the end.
  async (page: Page) => {
    const stay = page.getByTestId('stay')
    await stay.click()
    await expect(cell(page, '2026-12-12')).toHaveAttribute('data-in-range', 'true')
    await expect(cell(page, '2026-12-16')).not.toHaveAttribute('data-in-range', 'true')
    await cell(page, '2026-12-18').click()
    await cell(page, '2026-12-16').click()
    await expect(page.getByTestId('stay-value')).toHaveText('Stay: 2026-12-16 to 2026-12-18')
    await expect(stay).toHaveAttribute('aria-expanded', 'false')
  },
  // The range between the start and the day under the pointer shows while the end is open.
  async (page: Page) => {
    await page.getByTestId('stay').click()
    await cell(page, '2026-12-05').click()
    await cell(page, '2026-12-09').hover()
    await expect(cell(page, '2026-12-07')).toHaveAttribute('data-in-range', 'true')
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('stay-value')).toHaveText('Stay: 2026-12-16 to 2026-12-18')
  },
  // Strings stay strings; a preset sets both ends.
  async (page: Page) => {
    await page.getByTestId('period').click()
    await cell(page, '2026-12-20').click()
    await cell(page, '2026-12-22').click()
    await expect(page.getByTestId('period-value')).toHaveText('Period: 2026-12-20 to 2026-12-22')
    await page.getByTestId('period').click()
    await page.getByRole('button', { name: 'First week' }).click()
    await expect(page.getByTestId('period-value')).toHaveText('Period: 2026-12-01 to 2026-12-07')
  },
  // The keyboard: the field moves into the grid, Enter chooses a day and the end field takes the next one.
  async (page: Page) => {
    const window = page.getByTestId('window')
    await window.focus()
    await page.keyboard.press('ArrowDown')
    await expect(page.locator('[role="gridcell"][tabindex="0"]')).toBeFocused()
    await page.keyboard.press('Enter')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await page.getByRole('button', { name: 'OK' }).click()
    await expect(page.getByTestId('window-value')).toHaveText(/^Window: \d{4}-\d{2}-\d{2} 00:00 to \d{4}-\d{2}-\d{2} 00:00$/)
  },
]
