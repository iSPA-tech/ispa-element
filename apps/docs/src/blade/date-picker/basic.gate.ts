import { expect, type Page } from '@playwright/test'

const HEIGHTS = { xs: 24, sm: 28, base: 32, md: 36, lg: 40 }
const cell = (page: Page, iso: string) => page.locator(`[role="gridcell"][data-date="${iso}"]:visible`)

/** Scripted actions for the gate (static page): the keyboard through the calendar, disabled days, valueFormat, time, and footprint. */
export const gateActions = [
  // WAI-ARIA grid: the field moves into the grid, arrows and PageUp move, Enter chooses and the focus returns.
  async (page: Page) => {
    const due = page.getByTestId('due')
    // Before Alpine runs the field is a plain text input holding the value, and `name` is on it.
    await expect(due).toHaveValue('2026-12-14')
    await due.focus()
    await page.keyboard.press('ArrowDown')
    await expect(due).toHaveAttribute('aria-expanded', 'true')
    await expect(cell(page, '2026-12-14')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(cell(page, '2026-12-15')).toBeFocused()
    await page.keyboard.press('PageUp')
    await expect(cell(page, '2026-11-15')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('due-value')).toHaveText('Due: 2026-11-15')
    await expect(due).toHaveAttribute('aria-expanded', 'false')
    await expect(due).toBeFocused()
    await expect(due).toHaveValue('2026-11-15')
    // The name moved to a hidden input that posts the value format.
    await expect(page.locator('input[type="hidden"][name="due"]')).toHaveValue('2026-11-15')
    await expect(due).not.toHaveAttribute('name', /./)
    // Esc closes and keeps the value.
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Escape')
    await expect(due).toBeFocused()
    await expect(page.getByTestId('due-value')).toHaveText('Due: 2026-11-15')
  },
  // A string with valueFormat stays a string; typing is read with the format.
  async (page: Page) => {
    const birthday = page.getByTestId('birthday')
    await birthday.click()
    await cell(page, '2026-12-20').click()
    await expect(page.getByTestId('birthday-value')).toHaveText('Birthday: 20/12/2026')
    await birthday.fill('01/01/2027')
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('birthday-value')).toHaveText('Birthday: 01/01/2027')
  },
  // Disabled days (a data list and a minimum): not chosen by a click, and marked for a screen reader.
  async (page: Page) => {
    await page.getByTestId('workday').click()
    const sunday = cell(page, '2026-12-20')
    await expect(sunday).toHaveAttribute('aria-disabled', 'true')
    await expect(cell(page, '2026-12-09')).toHaveAttribute('aria-disabled', 'true')
    await sunday.dispatchEvent('click') // a disabled cell cannot be clicked with the pointer
    await expect(page.getByTestId('workday-value')).toHaveText('Working day: 2026-12-15')
    await cell(page, '2026-12-16').click()
    await expect(page.getByTestId('workday-value')).toHaveText('Working day: 2026-12-16')
  },
  // With a time the value is committed with OK. The panel sits under the field and inside the viewport.
  async (page: Page) => {
    const meeting = page.getByTestId('meeting')
    await meeting.click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveAttribute('data-placement', /./)
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState === 'finished' || a.effect?.getComputedTiming().iterations === Infinity), null, { polling: 'raf' })
    const field = (await page.locator('.i-picker', { has: meeting }).boundingBox())!
    const panel = (await page.getByRole('dialog').boundingBox())!
    // Under the field, or above it when there is no room below (the floating helper flips); never over it.
    const view = page.viewportSize()!
    expect(panel.y >= field.y + field.height - 1 || panel.y + panel.height <= field.y + 1).toBe(true)
    expect(panel.y).toBeGreaterThanOrEqual(0)
    expect(panel.y + panel.height).toBeLessThanOrEqual(view.height)
    expect(panel.x).toBeGreaterThanOrEqual(0)
    expect(panel.x + panel.width).toBeLessThanOrEqual(view.width)
    await cell(page, '2026-12-16').click()
    await page.locator('[data-column="hour"] [data-value="9"]:visible').click()
    await page.getByRole('button', { name: 'OK' }).click()
    await expect(page.getByTestId('meeting-value')).toHaveText('Meeting: 2026-12-16 09:30')
  },
  // Presets, and the month grid.
  async (page: Page) => {
    await page.getByTestId('holiday').click()
    await page.getByRole('button', { name: 'Christmas' }).click()
    await expect(page.getByTestId('holiday-value')).toHaveText('Holiday: 2026-12-25')
    await page.getByTestId('month').click()
    await page.locator('[role="gridcell"][data-month$="-03"]:visible').click()
    await expect(page.getByTestId('month-value')).toHaveText(/^Month: \d{4}-03$/)
  },
  // The clear button takes the icon's place while the pointer is over the field.
  async (page: Page) => {
    const field = page.locator('.i-picker', { has: page.getByTestId('due') })
    await page.mouse.move(0, 0)
    await expect(field.locator('[data-part="clear"]')).toBeHidden()
    await expect(field.locator('[data-part="icon"]')).toBeVisible()
    await field.hover()
    await expect(field.locator('[data-part="icon"]')).toBeHidden()
    await field.locator('[data-part="clear"]').click()
    await expect(page.getByTestId('due-value')).toHaveText('Due:')
  },
  // Footprint: a date picker is as tall as the input and the button of the same size.
  async (page: Page) => {
    for (const [size, height] of Object.entries(HEIGHTS)) {
      const row = page.locator(`[data-row="${size}"]`)
      expect((await row.locator('.i-picker').boundingBox())?.height, `picker ${size}`).toBe(height)
      expect((await row.locator('.i-input').boundingBox())?.height, `input ${size}`).toBe(height)
      expect((await row.getByRole('button', { name: 'Save' }).boundingBox())?.height, `button ${size}`).toBe(height)
    }
  },
]
