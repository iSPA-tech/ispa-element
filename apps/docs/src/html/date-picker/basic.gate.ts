import { expect, type Page } from '@playwright/test'

const HEIGHTS = { xs: 24, sm: 28, base: 32, md: 36, lg: 40 }
const cell = (page: Page, iso: string) => page.locator(`[role="gridcell"][data-date="${iso}"]`)
const field = (page: Page, name: string) => page.getByRole('combobox', { name, exact: true })
const value = (page: Page, name: string) => page.getByTestId(name)

/** Scripted actions for the gate: the keyboard through the calendar, blocked days, typing, a time, presets and the footprint. */
export const gateActions = [
  // WAI-ARIA grid: the field moves into the grid, arrows and PageUp move, Enter chooses and the focus returns.
  async (page: Page) => {
    const due = field(page, 'Due date')
    await due.focus()
    await page.keyboard.press('ArrowDown')
    await expect(due).toHaveAttribute('aria-expanded', 'true')
    await expect(cell(page, '2026-12-14')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(cell(page, '2026-12-15')).toBeFocused()
    await page.keyboard.press('PageUp')
    await expect(cell(page, '2026-11-15')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(value(page, 'due')).toHaveText('2026-11-15')
    await expect(due).toHaveAttribute('aria-expanded', 'false')
    await expect(due).toBeFocused()
    await expect(due).toHaveValue('2026-11-15')
    // Escape closes and keeps the value.
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Escape')
    await expect(due).toBeFocused()
    await expect(value(page, 'due')).toHaveText('2026-11-15')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  },
  // The field shows its own format, reads it when typed, and the native input keeps the ISO date.
  async (page: Page) => {
    const birthday = field(page, 'Birthday')
    await expect(birthday).toHaveValue('14/12/2026')
    await birthday.click()
    await cell(page, '2026-12-20').click()
    await expect(value(page, 'birthday')).toHaveText('2026-12-20')
    await birthday.fill('01/01/2027')
    await page.keyboard.press('Enter')
    await expect(value(page, 'birthday')).toHaveText('2027-01-01')
    // Text that is no date stays, with the reason, and the value is the last date. Escape drops the text.
    await birthday.fill('soon')
    await page.keyboard.press('Enter')
    await expect(birthday).toHaveValue('soon')
    await expect(birthday).toHaveAttribute('aria-invalid', 'true')
    await expect(birthday).toHaveAccessibleDescription(/dd\/mm\/yyyy|DD\/MM\/YYYY/)
    await expect(value(page, 'birthday')).toHaveText('2027-01-01')
    await page.keyboard.press('Escape')
    await expect(birthday).toHaveValue('01/01/2027')
    await expect(birthday).not.toHaveAttribute('aria-invalid')
    await page.keyboard.press('Escape')
  },
  // Blocked by `min` and by the page: not chosen by a click, and marked for a screen reader.
  async (page: Page) => {
    await field(page, 'Working day').click()
    for (const day of ['2026-12-20', '2026-12-09']) {
      await expect(cell(page, day)).toHaveAttribute('aria-disabled', 'true')
      await cell(page, day).dispatchEvent('click')
    }
    await expect(value(page, 'workday')).toHaveText('2026-12-15')
    await cell(page, '2026-12-16').click()
    await expect(value(page, 'workday')).toHaveText('2026-12-16')
  },
  // With a time the value is taken with OK. The panel sits beside the field and inside the viewport.
  async (page: Page) => {
    const meeting = field(page, 'Meeting')
    await meeting.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toHaveAttribute('data-placement', /./)
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState === 'finished' || a.effect?.getComputedTiming().iterations === Infinity), null, { polling: 'raf' })
    const box = (await page.locator('ispa-picker', { has: meeting }).boundingBox())!
    const panel = (await dialog.boundingBox())!
    const view = page.viewportSize()!
    expect(panel.y >= box.y + box.height - 1 || panel.y + panel.height <= box.y + 1).toBe(true)
    expect(panel.y).toBeGreaterThanOrEqual(0)
    expect(panel.y + panel.height).toBeLessThanOrEqual(view.height)
    expect(panel.x).toBeGreaterThanOrEqual(0)
    expect(panel.x + panel.width).toBeLessThanOrEqual(view.width)
    await cell(page, '2026-12-16').click()
    await page.locator('[data-column="hour"] [data-value="9"]').click()
    await expect(value(page, 'meeting')).toHaveText('2026-12-14T08:30')
    await page.getByRole('button', { name: 'OK' }).click()
    await expect(value(page, 'meeting')).toHaveText('2026-12-16T09:30')
    await expect(meeting).toHaveValue('2026-12-16 09:30')
  },
  // Presets, and the other kinds: each writes what a native input of that type has.
  async (page: Page) => {
    await field(page, 'Holiday').click()
    await page.getByRole('button', { name: 'Christmas' }).click()
    await expect(value(page, 'holiday')).toHaveText('2026-12-25')
    await field(page, 'Month').click()
    await page.getByRole('gridcell', { name: 'Mar' }).click()
    await expect(value(page, 'month')).toHaveText(/^\d{4}-03$/)
    await field(page, 'Quarter').click()
    await page.getByRole('gridcell', { name: 'Q3' }).click()
    await expect(value(page, 'quarter')).toHaveText(/^\d{4}-Q3$/)
    await field(page, 'Year').click()
    await page.locator('[role="gridcell"]').nth(3).click()
    await expect(value(page, 'year')).toHaveText(/^\d{4}$/)
    const week = field(page, 'Week')
    await week.fill('2026-W53')
    await page.keyboard.press('Enter')
    await expect(value(page, 'week')).toHaveText('2026-W53')
    await week.click()
    await cell(page, '2027-01-05').click()
    await expect(value(page, 'week')).toHaveText('2027-W01')
  },
  // The clear button takes the icon's place while the pointer is over the field.
  async (page: Page) => {
    const due = page.locator('ispa-picker', { has: field(page, 'Due date') })
    await page.mouse.move(0, 0)
    await expect(due.locator('.ispa-picker__clear')).toBeHidden()
    await expect(due.locator('.ispa-picker__icon')).toBeVisible()
    await due.hover()
    await expect(due.locator('.ispa-picker__icon')).toBeHidden()
    await due.locator('.ispa-picker__clear').click()
    await expect(value(page, 'due')).toHaveText('')
    await expect(due.locator('.ispa-picker__clear')).toHaveCount(0)
  },
  // Footprint: a date picker is as tall as the input and the button of the same size.
  async (page: Page) => {
    for (const [size, height] of Object.entries(HEIGHTS)) {
      const row = page.locator(`[data-row="${size}"]`)
      for (const part of ['ispa-picker', '.ispa-input', 'button']) expect((await row.locator(part).first().boundingBox())?.height, `${part} ${size}`).toBe(height)
    }
  },
]
