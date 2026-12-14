import { expect, type Page } from '@playwright/test'

// The count is drawn by the server: above the limit it is capped, at zero it is left out.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await expect(page.locator('[data-part="count"]').first()).toHaveText('8')
    await expect(page.locator('[data-part="count"]').nth(1)).toHaveText('99+')
    await expect(page.locator('[data-part="count"]').nth(2)).toHaveText('999+')
  },
  async (page) => {
    // Zero shows only with show-zero.
    await expect(page.getByRole('button', { name: 'Drafts' }).locator('xpath=..').locator('[data-part="count"]')).toHaveText('0')
    await expect(page.locator('[data-part="dot"]')).toHaveCount(1)
  },
]
