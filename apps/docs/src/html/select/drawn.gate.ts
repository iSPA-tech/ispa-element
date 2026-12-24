import { expect, type Page } from '@playwright/test'

const field = (page: Page, name: string) => page.locator('ispa-select', { has: page.locator(`select[name="${name}"]`) })
const box = (page: Page, name: string) => field(page, name).getByRole('combobox')

/** Scripted actions for the gate: the keyboard through the drawn list, the clear button, search, and several values. */
export const gateActions = [
  async (page: Page) => {
    const status = box(page, 'status')
    await expect(status).toHaveAccessibleName('Status')
    await expect(status).toHaveAccessibleDescription('Chờ duyệt')
    await status.focus()
    await page.keyboard.press('ArrowDown')
    await expect(status).toHaveAttribute('aria-expanded', 'true')
    // It opens on the chosen option, and the next arrow moves on.
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('status-value')).toHaveText('Status: published')
    await expect(status).toHaveAttribute('aria-expanded', 'false')
    await expect(status).toBeFocused()
    // Esc closes and keeps the value.
    await page.keyboard.press('Enter')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Escape')
    await expect(status).toHaveAttribute('aria-expanded', 'false')
    await expect(page.getByTestId('status-value')).toHaveText('Status: published')
  },
  // The clear button takes the place of the arrow while the pointer is over the field.
  async (page: Page) => {
    const clear = field(page, 'status').getByRole('button', { name: 'Clear' })
    await page.mouse.move(0, 0)
    await expect(clear).toBeHidden()
    await field(page, 'status').hover()
    await clear.click()
    await expect(page.getByTestId('status-value')).toHaveText('Status:')
    await expect(field(page, 'status').locator('.ispa-select__value')).toHaveText('Trạng thái')
  },
  async (page: Page) => {
    const city = box(page, 'city')
    await city.fill('sai')
    await expect(page.getByRole('option')).toHaveCount(1)
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('city-value')).toHaveText('City: 4')
    // The list is under the field and at least as wide.
    await city.click()
    await expect(page.getByRole('listbox')).toBeVisible()
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState === 'finished' || a.effect?.getComputedTiming().iterations === Infinity), null, { polling: 'raf' })
    const [under, list] = [(await field(page, 'city').boundingBox())!, (await page.getByRole('listbox').boundingBox())!]
    expect(list.y).toBeGreaterThanOrEqual(under.y + under.height)
    expect(list.width).toBeGreaterThanOrEqual(under.width)
    await page.keyboard.press('Escape')
  },
  async (page: Page) => {
    const days = box(page, 'days')
    await days.click()
    await page.getByRole('option', { name: 'Thứ tư' }).click()
    await expect(page.getByTestId('days-value')).toHaveText('Days: mon, wed')
    // The list stays open for the next one, and Backspace takes the last one away.
    await expect(page.getByRole('listbox')).toBeVisible()
    await page.keyboard.press('Backspace')
    await expect(page.getByTestId('days-value')).toHaveText('Days: mon')
    await page.keyboard.press('Escape')
    await field(page, 'days').getByRole('button', { name: 'Remove Thứ hai' }).click()
    await expect(page.getByTestId('days-value')).toHaveText('Days:')
  },
]
