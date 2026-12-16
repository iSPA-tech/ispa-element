import { expect, type Page } from '@playwright/test'

const longText = (page: Page) => page.locator('.i-read-more').filter({ hasText: 'Lan Anh' })
const shortText = (page: Page) => page.locator('.i-read-more').filter({ hasText: 'Open every day' })

// The long text is cut and has a button; the short one fits in three lines and has none. Opening keeps the focus on the
// button, and closing puts the clamp back.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    const long = longText(page)
    const short = shortText(page)
    await expect(short.locator('button:visible')).toHaveCount(0)
    const button = long.getByRole('button', { name: 'Read more' })
    await expect(button).toBeVisible()
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    const cut = (await long.locator('[data-part="body"]').boundingBox())!.height
    await button.focus()
    await page.keyboard.press('Enter')
    const open = long.getByRole('button', { name: 'Show less' })
    await expect(open).toHaveAttribute('aria-expanded', 'true')
    await expect(open).toBeFocused()
    expect((await long.locator('[data-part="body"]').boundingBox())!.height).toBeGreaterThan(cut)
    await page.keyboard.press('Space')
    await expect(long.getByRole('button', { name: 'Read more' })).toBeFocused()
    expect((await long.locator('[data-part="body"]').boundingBox())!.height).toBeCloseTo(cut, 0)
  },
  async (page) => {
    // At 320px the long text still has its button, the short one still has none, and nothing scrolls sideways.
    await page.setViewportSize({ width: 320, height: 700 })
    await expect(longText(page).getByRole('button', { name: 'Read more' })).toBeVisible()
    await expect(shortText(page).locator('button:visible')).toHaveCount(0)
    const scroll = await page.evaluate(() => document.documentElement.scrollWidth)
    expect(scroll).toBeLessThanOrEqual(320)
  },
]
