import { expect, type Page } from '@playwright/test'

export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    // Each language is a link with its own name, hreflang and lang; the current one is bold text, not a link.
    const nav = page.getByRole('navigation', { name: 'Site language' })
    await expect(nav.getByRole('link')).toHaveText(['Tiếng Việt', 'Français'])
    await expect(nav.getByRole('link', { name: 'Tiếng Việt' })).toHaveAttribute('hreflang', 'vi')
    await expect(nav.getByRole('link', { name: 'Français' })).toHaveAttribute('lang', 'fr')
    await expect(nav.locator('[aria-current="true"]')).toHaveText('English')
    await expect(nav.locator('a[aria-current]')).toHaveCount(0)
  },
  async (page) => {
    // At 320px the row wraps and the page does not scroll sideways.
    await page.setViewportSize({ width: 320, height: 700 })
    const width = await page.evaluate(() => document.documentElement.scrollWidth)
    expect(width).toBeLessThanOrEqual(320)
  },
]
