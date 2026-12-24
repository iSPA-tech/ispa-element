import { expect, type Page } from '@playwright/test'

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // Above the limit the count is capped; at zero it disappears.
  async (page) => {
    const count = page.locator('.ispa-badge-count__count').first()
    await expect(count).toHaveText('8')
    await page.getByRole('button', { name: 'Add 95 unread' }).click()
    await expect(count).toHaveText('99+')
  },
  async (page) => {
    await page.getByRole('button', { name: 'Mark all read' }).click()
    await expect(page.getByRole('button', { name: 'Inbox, unread' }).locator('xpath=..').locator('.ispa-badge-count__count')).toBeHidden()
  },
]
