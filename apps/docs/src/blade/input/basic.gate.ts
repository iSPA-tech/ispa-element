import { expect, type Page } from '@playwright/test'

const HEIGHTS = { xs: 24, sm: 28, base: 32, md: 36, lg: 40 }

/** Scripted actions for the gate: type and clear, show the password, search, and measure every size. */
export const gateActions = [
  async (page: Page) => {
    const name = page.getByTestId('name')
    await name.fill('Trần Thị Bình')
    await expect(page.locator('.i-input [data-part="count"]').first()).toHaveText('13 / 60')
    await page.locator('.i-input [data-part="clear"]').first().click()
    await expect(name).toHaveValue('')
    await expect(name).toBeFocused()
  },
  async (page: Page) => {
    const password = page.getByTestId('password')
    await expect(password).toHaveAttribute('type', 'password')
    await page.locator('[data-part="visibility"]').click()
    await expect(password).toHaveAttribute('type', 'text')
    await expect(password).toBeFocused()
  },
  // The search event comes from the input, so the listener on the tag hears Enter and the search button alike.
  async (page: Page) => {
    await page.getByTestId('search').fill('giáo xứ')
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('searched')).toHaveText('Searched: giáo xứ')
    await page.locator('[data-part="search"]').click()
    await expect(page.getByTestId('searched')).toHaveText('Searched: giáo xứ')
  },
  // Footprint: each size has the height of the contract, and an input is as tall as the button beside it.
  async (page: Page) => {
    // The page's styles and fonts have settled before anything is measured.
    await page.evaluate(() => document.fonts.ready)
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState === 'finished' || a.effect?.getComputedTiming().iterations === Infinity), null, { polling: 'raf' })
    for (const [size, height] of Object.entries(HEIGHTS)) {
      const row = page.locator(`[data-row="${size}"]`)
      const input = await row.locator('.i-input').boundingBox()
      const button = await row.getByRole('button', { name: 'Save' }).boundingBox()
      expect(input?.height, `input ${size}`).toBe(height)
      // The page's width class replaces the full-width default.
      expect(input?.width, `input ${size} width`).toBe(160)
      expect(button?.height, `button ${size}`).toBe(height)
    }
  },
]
