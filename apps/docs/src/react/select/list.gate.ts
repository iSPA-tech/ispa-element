import { expect, type Page } from '@playwright/test'

const HEIGHTS = { xs: 24, sm: 28, base: 32, md: 36, lg: 40 }
const root = (page: Page, id: string) => page.locator('.ispa-select', { has: page.getByTestId(id) })

/** Scripted actions for the gate: the keyboard through the list, the clear button, search, several values and every size. */
export const gateActions = [
  async (page: Page) => {
    const status = page.getByTestId('status')
    await expect(status).toHaveAccessibleName('Status')
    await expect(status).toHaveAccessibleDescription('Chờ duyệt')
    await status.focus()
    await page.keyboard.press('ArrowDown')
    await expect(status).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('status-value')).toHaveText('Status: published')
    await expect(status).toHaveAttribute('aria-expanded', 'false')
    await expect(status).toBeFocused()
    await page.keyboard.press('Enter')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Escape')
    await expect(status).toHaveAttribute('aria-expanded', 'false')
    await expect(page.getByTestId('status-value')).toHaveText('Status: published')
  },
  async (page: Page) => {
    const clear = root(page, 'status').getByRole('button', { name: 'Clear' })
    await page.mouse.move(0, 0)
    await expect(clear).toBeHidden()
    await root(page, 'status').hover()
    await clear.click()
    await expect(page.getByTestId('status-value')).toHaveText('Status:')
    await expect(root(page, 'status').locator('[data-part="value"]')).toHaveText('Trạng thái')
  },
  async (page: Page) => {
    const city = page.getByTestId('city')
    await city.fill('sai')
    await expect(page.getByRole('option')).toHaveCount(1)
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('city-value')).toHaveText('City: 4')
    await city.click()
    await expect(page.getByRole('listbox')).toBeVisible()
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState === 'finished' || a.effect?.getComputedTiming().iterations === Infinity), null, { polling: 'raf' })
    const [under, list] = [(await root(page, 'city').boundingBox())!, (await page.getByRole('listbox').boundingBox())!]
    expect(list.y).toBeGreaterThanOrEqual(under.y + under.height)
    expect(list.width).toBeGreaterThanOrEqual(under.width)
    await page.keyboard.press('Escape')
  },
  async (page: Page) => {
    await page.getByTestId('days').click()
    await page.getByRole('option', { name: 'Thứ tư' }).click()
    await expect(page.getByTestId('days-value')).toHaveText('Days: mon, wed')
    await expect(page.getByRole('listbox')).toBeVisible()
    await page.keyboard.press('Backspace')
    await expect(page.getByTestId('days-value')).toHaveText('Days: mon')
    await page.keyboard.press('Escape')
    await root(page, 'days').getByRole('button', { name: 'Remove Thứ hai' }).click()
    await expect(page.getByTestId('days-value')).toHaveText('Days:')
  },
  async (page: Page) => {
    for (const [size, height] of Object.entries(HEIGHTS)) {
      const row = page.locator(`[data-row="${size}"]`)
      expect((await row.locator('.ispa-select').boundingBox())?.height, `select ${size}`).toBe(height)
      expect((await row.locator('.ispa-input').boundingBox())?.height, `input ${size}`).toBe(height)
      expect((await row.getByRole('button', { name: 'Save' }).boundingBox())?.height, `button ${size}`).toBe(height)
    }
  },
]
