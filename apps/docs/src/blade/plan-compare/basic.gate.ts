import { expect, type Page } from '@playwright/test'

// "Differences only" hides the equal rows, the seat field rewrites the totals, and the table scrolls inside its region.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    const rows = page.locator('tbody tr:has(th[scope="row"])')
    await expect(rows).toHaveCount(8)
    await page.getByRole('checkbox').check()
    await expect(rows.filter({ visible: true })).toHaveCount(5)
    await page.getByRole('checkbox').uncheck()
    await expect(rows.filter({ visible: true })).toHaveCount(8)
  },
  async (page) => {
    const totals = page.locator('[data-part="total"]')
    await expect(totals.nth(1)).toHaveText('$59')
    await page.getByRole('spinbutton').fill('10')
    await expect(totals.nth(1)).toHaveText('$89')
    await expect(totals.nth(2)).toHaveText('Contact us')
  },
  async (page) => {
    await page.setViewportSize({ width: 375, height: 800 })
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(0)
    await page.setViewportSize({ width: 1280, height: 800 })
  },
]
