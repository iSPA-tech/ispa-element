import { expect, type Page } from '@playwright/test'

// With `placement="top"` the bar sits against the top edge. The test leaves the browser online.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.context().setOffline(true)
    const bar = page.locator('.i-network-status').locator('[data-part="bar"]')
    await expect(bar).toBeVisible()
    const box = await bar.boundingBox()
    expect(box?.y ?? 999).toBeLessThan(40)
    await page.context().setOffline(false)
    await expect(bar).toContainText('Back online')
  },
]
