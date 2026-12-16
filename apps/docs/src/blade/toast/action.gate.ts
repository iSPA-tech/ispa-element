import { expect, type Page } from '@playwright/test'

const toast = (page: Page, text: string) => page.locator('[data-part="toast"]').filter({ hasText: text })
const posts = (page: Page) => page.getByTestId('posts').locator('li > span:first-child').allTextContents()

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // Delete shows a message with an Undo button that comes before Dismiss in the tab order.
  async (page) => {
    await page.getByRole('button', { name: 'Delete Spring offers' }).click()
    const message = toast(page, 'Post deleted')
    await expect(message).toBeVisible()
    expect(await posts(page)).toEqual(['Welcome to the site'])
    await expect(message.locator('button')).toHaveText(['Undo', ''])
    await message.getByRole('button', { name: 'Undo' }).focus()
    await page.keyboard.press('Tab')
    await expect(message.getByRole('button', { name: 'Dismiss' })).toBeFocused()
  },
  // The message stays past the usual 3 seconds while its button is reachable; Undo restores the post and closes it.
  async (page) => {
    await page.waitForTimeout(3500)
    const message = toast(page, 'Post deleted')
    await expect(message).toBeVisible()
    await message.getByRole('button', { name: 'Undo' }).click()
    await expect(message).toHaveCount(0)
    await expect.poll(() => posts(page)).toEqual(['Spring offers', 'Welcome to the site'])
  },
]
