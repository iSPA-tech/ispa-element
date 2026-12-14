import { expect, type Page } from '@playwright/test'

const item = (page: Page, text: string) => page.locator('[data-part="notification"]').filter({ hasText: text })

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // A success notification appears in the stack and is announced politely with its description.
  async (page) => {
    await page.getByRole('button', { name: 'Success' }).click()
    await expect(item(page, 'Order shipped')).toBeVisible()
    await expect(page.locator('.i-notification [data-part="announcer"][aria-live="polite"]')).toContainText('Order shipped. The customer gets an email')
    await expect(page.locator('[data-part="stack"][data-placement="topRight"]')).toHaveCount(1)
  },
  // An error stays, is announced assertively, and Escape dismisses it while the focus is inside it.
  async (page) => {
    await page.getByRole('button', { name: 'Error (stays)' }).click()
    const error = item(page, 'Payment failed')
    await expect(error).toBeVisible()
    await expect(page.locator('.i-notification [data-part="announcer"][aria-live="assertive"]')).toContainText('Payment failed')
    await error.getByRole('button', { name: 'Dismiss' }).focus()
    await page.keyboard.press('Escape')
    await expect(error).toHaveCount(0)
  },
  // The same key replaces in place; a key closes its notification.
  async (page) => {
    await page.getByRole('button', { name: 'Run a backup' }).click()
    await expect(item(page, 'Backup running')).toBeVisible()
    await expect(item(page, 'Backup finished')).toBeVisible()
    await expect(item(page, 'Backup running')).toHaveCount(0)
    await page.getByRole('button', { name: 'Offer an update' }).click()
    await expect(item(page, 'A new version is ready')).toBeVisible()
    await page.getByRole('button', { name: 'Withdraw the update' }).click()
    await expect(item(page, 'A new version is ready')).toHaveCount(0)
  },
  // "Close all" empties the stack.
  async (page) => {
    await page.getByRole('button', { name: 'Plain' }).click()
    await expect(item(page, 'Plain, without an icon')).toBeVisible()
    await page.getByRole('button', { name: 'Close all' }).click()
    await expect(page.locator('[data-part="notification"]')).toHaveCount(0)
  },
]
