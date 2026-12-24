import { expect, type Page } from '@playwright/test'

const cell = (page: Page, iso: string) => page.locator(`[role="gridcell"][data-date="${iso}"]`)
const field = (page: Page, name: string) => page.getByRole('combobox', { name, exact: true })

/** Scripted actions for the gate: start before end, the range between, presets, and the keyboard. */
export const gateActions = [
  // The later day first: the two swap, so the start is never after the end.
  async (page: Page) => {
    const start = field(page, 'Start date')
    await start.click()
    await expect(cell(page, '2026-12-12')).toHaveClass(/in-range/)
    await expect(cell(page, '2026-12-16')).not.toHaveClass(/in-range/)
    await cell(page, '2026-12-18').click()
    await expect(start).toHaveValue('2026-12-18')
    await cell(page, '2026-12-16').click()
    await expect(page.getByTestId('stay')).toHaveText('2026-12-16 to 2026-12-18')
    await expect(start).toHaveAttribute('aria-expanded', 'false')
  },
  // The range between the start and the day under the pointer shows while the end is open; Escape brings the value back.
  async (page: Page) => {
    await field(page, 'Start date').click()
    await cell(page, '2026-12-05').click()
    await cell(page, '2026-12-09').hover()
    await expect(cell(page, '2026-12-07')).toHaveClass(/in-range/)
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('stay')).toHaveText('2026-12-16 to 2026-12-18')
    await expect(field(page, 'Start date')).toHaveValue('2026-12-16')
  },
  // A press on the end only changes the end; a preset sets both.
  async (page: Page) => {
    await field(page, 'Period end').click()
    await cell(page, '2026-12-22').click()
    await expect(page.getByTestId('period')).toHaveText('2026-12-01 to 2026-12-22')
    await field(page, 'Period start').click()
    await page.getByRole('button', { name: 'First week' }).click()
    await expect(page.getByTestId('period')).toHaveText('2026-12-01 to 2026-12-07')
  },
  // The keyboard: the field moves into the grid, Enter chooses a day and the end field takes the next one.
  async (page: Page) => {
    await field(page, 'Window start').focus()
    await page.keyboard.press('ArrowDown')
    await expect(page.locator('[role="gridcell"][tabindex="0"]')).toBeFocused()
    await page.keyboard.press('Enter')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await page.getByRole('button', { name: 'OK' }).click()
    await expect(page.getByTestId('window')).toHaveText(/^\d{4}-\d{2}-\d{2}T00:00 to \d{4}-\d{2}-\d{2}T00:00$/)
  },
]
