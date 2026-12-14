import { expect, type Page } from '@playwright/test'

const HEIGHTS = { xs: 24, sm: 28, base: 32, md: 36, lg: 40 }

/** Scripted actions for the gate: the keyboard through a select, search, tags, and the footprint of every size. */
export const gateActions = [
  async (page: Page) => {
    const status = page.getByTestId('status')
    await status.focus()
    await page.keyboard.press('ArrowDown')
    await expect(status).toHaveAttribute('aria-expanded', 'true')
    // Opens on the chosen option; the next arrow moves on, the disabled one is skipped and the list wraps.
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
  // The clear button takes the arrow's place while the pointer is over the field.
  async (page: Page) => {
    const field = page.locator('.i-select', { has: page.getByTestId('status') })
    await page.mouse.move(0, 0)
    await expect(field.locator('[data-part="clear"]')).toBeHidden()
    await expect(field.locator('[data-part="arrow"]')).toBeVisible()
    await field.hover()
    await expect(field.locator('[data-part="arrow"]')).toBeHidden()
    await field.locator('[data-part="clear"]').click()
    await expect(page.getByTestId('status-value')).toHaveText('Status:')
    await expect(field.locator('[data-part="placeholder"]')).toHaveText('Trạng thái')
  },
  async (page: Page) => {
    const city = page.getByTestId('city')
    await city.fill('sài')
    await expect(page.getByRole('option')).toHaveCount(1)
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('city-value')).toHaveText('City: 4')
    // The list sits under the field and is at least as wide.
    await city.click()
    const field = (await page.locator('.i-select', { has: city }).boundingBox())!
    // The list is hidden until it has its place, so the first box seen is the placed one.
    await expect(page.getByRole('listbox')).toBeVisible()
    // With the expressive layer on the list scales in; the box is read once the entry animation has finished.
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
