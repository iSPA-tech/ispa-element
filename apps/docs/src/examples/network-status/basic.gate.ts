import { expect, type Page } from '@playwright/test'

// Offline emulation raises the page's own `offline` and `online` events. The test leaves the browser online.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.setViewportSize({ width: 375, height: 812 })
    const status = page.locator('.i-network-status')
    await expect(status).toHaveAttribute('data-state', 'online')
    await expect(status.locator('[data-part="bar"]:visible')).toHaveCount(0)
    await page.context().setOffline(true)
    await expect(status).toHaveAttribute('data-state', 'offline')
    await expect(status.getByText('You are offline. Changes may not be saved.')).toBeVisible()
    await page.context().setOffline(false)
    await expect(status).toHaveAttribute('data-state', 'restored')
    await expect(status.getByText('Back online')).toBeVisible()
    await expect(status.locator('[data-part="bar"]:visible')).toHaveCount(0, { timeout: 6_000 })
    await expect(status).toHaveAttribute('data-state', 'online')
  },
]
