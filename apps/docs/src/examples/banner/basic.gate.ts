import { expect, type Page } from '@playwright/test'

// Both banners show after mount; closing one hides it and the choice survives a reload.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    const banners = page.locator('.i-banner')
    await expect(banners).toHaveCount(2)
    await expect(banners.nth(0)).toBeVisible()
    await expect(banners.nth(1)).toBeVisible()
    await banners.nth(0).locator('[data-part="close"]').click()
    await expect(banners.nth(0)).toBeHidden()
  },
  async (page) => {
    await page.reload()
    await expect(page.locator('.i-banner').nth(1)).toBeVisible()
    await expect(page.locator('.i-banner').nth(0)).toBeHidden()
    await page.locator('.i-banner').nth(1).getByRole('button').first().click()
    await expect(page.locator('.i-banner').nth(1)).toBeHidden()
  },
]
