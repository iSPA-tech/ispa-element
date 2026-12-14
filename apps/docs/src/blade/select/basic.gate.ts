import { expect, type Page } from '@playwright/test'

const HEIGHTS = { xs: 24, sm: 28, base: 32, md: 36, lg: 40 }

/**
 * Scripted actions for the gate on the server-rendered select: a native select for one value (the phone's own
 * picker), and the combobox for search, several values and tags. The keyboard goes through the combobox only.
 */
export const gateActions = [
  async (page: Page) => {
    const status = page.getByTestId('status')
    await expect(status).toHaveValue('review')
    await status.selectOption('published')
    await expect(page.getByTestId('status-value')).toHaveText('Status: published')
    // The disabled option cannot be chosen; the empty option clears.
    await expect(status.locator('option[value="archived"]')).toBeDisabled()
    await status.selectOption('')
    await expect(page.getByTestId('status-value')).toHaveText('Status:')
  },
  async (page: Page) => {
    const city = page.getByTestId('city')
    await city.fill('sài')
    await expect(page.getByRole('listbox').getByRole('option')).toHaveCount(1)
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('city-value')).toHaveText('City: 4')
    // The list sits under the field and is at least as wide.
    await city.click()
    const field = (await page.locator('.i-select', { has: city }).boundingBox())!
    await expect(page.getByRole('listbox')).toBeVisible()
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState === 'finished' || a.effect?.getComputedTiming().iterations === Infinity), null, { polling: 'raf' })
    const list = (await page.getByRole('listbox').boundingBox())!
    expect(list.y).toBeGreaterThanOrEqual(field.y + field.height)
    expect(list.width).toBeGreaterThanOrEqual(field.width)
    await page.keyboard.press('Escape')
  },
  async (page: Page) => {
    const keywords = page.getByTestId('keywords')
    await keywords.fill('giáo xứ')
    await page.keyboard.press('Enter')
    await keywords.pressSequentially('lễ,')
    await expect(page.getByTestId('keywords-value')).toHaveText('Keywords: tin tức | giáo xứ | lễ')
    await page.keyboard.press('Backspace')
    await expect(page.getByTestId('keywords-value')).toHaveText('Keywords: tin tức | giáo xứ')
    await page.keyboard.press('Escape')
  },
  // Every chosen value is one hidden input, so a plain form posts it.
  async (page: Page) => {
    const days = page.locator('.i-select', { has: page.getByTestId('days') })
    await expect(days.locator('input[type="hidden"][name="days[]"]')).toHaveCount(1)
    await page.getByTestId('days').focus()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(days.locator('input[type="hidden"][name="days[]"]')).toHaveCount(2)
    await page.keyboard.press('Escape')
  },
  // Footprint: a select is as tall as the input and the button of the same size.
  async (page: Page) => {
    for (const [size, height] of Object.entries(HEIGHTS)) {
      const row = page.locator(`[data-row="${size}"]`)
      expect((await row.locator('.i-select').boundingBox())?.height, `select ${size}`).toBe(height)
      expect((await row.locator('.i-select').boundingBox())?.width, `select ${size} width`).toBe(144)
      expect((await row.locator('.i-input').boundingBox())?.height, `input ${size}`).toBe(height)
      expect((await row.getByRole('button', { name: 'Save' }).boundingBox())?.height, `button ${size}`).toBe(height)
    }
  },
]
