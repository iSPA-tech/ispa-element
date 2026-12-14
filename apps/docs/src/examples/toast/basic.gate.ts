import { expect, type Page } from '@playwright/test'

const toast = (page: Page, text: string) => page.locator('[data-part="toast"]').filter({ hasText: text })

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // A success message appears and is announced politely.
  async (page) => {
    await page.getByRole('button', { name: 'Success' }).click()
    await expect(toast(page, 'Changes saved')).toBeVisible()
    await expect(page.locator('.i-toast [data-part="announcer"][aria-live="polite"]')).toHaveText('Changes saved')
  },
  // An error stays, is announced assertively, and Escape dismisses it while the focus is inside it.
  async (page) => {
    await page.getByRole('button', { name: 'Error (stays)' }).click()
    const error = toast(page, 'Could not save')
    await expect(error).toBeVisible()
    await expect(page.locator('.i-toast [data-part="announcer"][aria-live="assertive"]')).toContainText('Could not save')
    await error.getByRole('button', { name: 'Dismiss' }).focus()
    await page.keyboard.press('Escape')
    await expect(error).toHaveCount(0)
  },
  // Loading is replaced in place by its result (same key).
  async (page) => {
    await page.getByRole('button', { name: 'Publish', exact: true }).click()
    await expect(toast(page, 'Publishing the post')).toBeVisible()
    await expect(toast(page, 'Post published')).toBeVisible()
    await expect(toast(page, 'Publishing the post')).toHaveCount(0)
  },
  // A button inside a message works, and "Close all" empties the stack.
  async (page) => {
    await page.getByRole('button', { name: 'Remove a tag (with Undo)' }).click()
    await toast(page, 'Tag "Featured" removed').getByRole('button', { name: 'Undo' }).click()
    await expect(page.getByTestId('restored')).toHaveText('Undo used: 1')
    await page.getByRole('button', { name: 'Close all' }).click()
    await expect(page.locator('[data-part="toast"]')).toHaveCount(0)
  },
  // Focus is kept: dismissing the focused message moves to the next one, and after the last one the focus
  // returns to the button it came from.
  async (page) => {
    await page.getByRole('button', { name: 'Warning (6s)' }).click()
    const opener = page.getByRole('button', { name: 'Error (stays)' })
    await opener.click()
    await expect(page.locator('[data-part="toast"]')).toHaveCount(2)
    await toast(page, 'Storage is almost full').getByRole('button', { name: 'Dismiss' }).focus()
    await page.keyboard.press('Escape')
    await expect(toast(page, 'Storage is almost full')).toHaveCount(0)
    await expect(toast(page, 'Could not save').getByRole('button', { name: 'Dismiss' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.locator('[data-part="toast"]')).toHaveCount(0)
    await expect(opener).toBeFocused()
  },
]
