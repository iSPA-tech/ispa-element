import { expect, type Page } from '@playwright/test'

// Scrolling to a heading marks its link as current; a click scrolls to the heading and puts it in the address bar.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    const links = page.locator('[data-part="link"]')
    await expect(links).toHaveCount(5)
    await page.evaluate(() => document.getElementById('use')!.scrollIntoView({ behavior: 'instant', block: 'start' }))
    await expect(links.nth(2)).toHaveAttribute('aria-current', 'location')
    await expect(links.nth(0)).not.toHaveAttribute('aria-current', 'location')
  },
  async (page) => {
    await page.locator('[data-part="link"]').nth(4).click()
    await expect(page).toHaveURL(/#ship$/)
    await expect(page.locator('[data-part="link"]').nth(4)).toHaveAttribute('aria-current', 'location')
  },
]
