import { expect, type Page } from '@playwright/test'

const HEIGHTS = { xs: 24, sm: 28, base: 32, md: 36, lg: 40 }

/** Scripted actions for the gate: arrow keys move and choose, segments switch, and each size is measured. */
export const gateActions = [
  async (page: Page) => {
    await page.getByLabel('Bản nháp').focus()
    // The disabled option is skipped.
    await page.keyboard.press('ArrowDown')
    await expect(page.getByTestId('status')).toHaveText('Status: published')
    await expect(page.getByLabel('Đã đăng')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(page.getByTestId('status')).toHaveText('Status: draft')
  },
  async (page: Page) => {
    await page.getByText('Board', { exact: true }).click()
    await expect(page.getByTestId('view')).toHaveText('View: board')
    await page.keyboard.press('ArrowRight')
    await expect(page.getByTestId('view')).toHaveText('View: calendar')
  },
  async (page: Page) => {
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState === 'finished' || a.effect?.getComputedTiming().iterations === Infinity), null, { polling: 'raf' })
    for (const [size, height] of Object.entries(HEIGHTS)) {
      const row = page.locator(`[data-row="${size}"]`)
      expect((await row.locator('.i-radio-button').first().boundingBox())?.height, `segment ${size}`).toBe(height)
      expect((await row.getByRole('button', { name: 'Reload' }).boundingBox())?.height, `button ${size}`).toBe(height)
    }
  },
]
