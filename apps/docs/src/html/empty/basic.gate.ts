import { expect, type Page } from '@playwright/test'

// The action fills the list, so the empty state leaves; emptying the list brings it back.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.getByRole('button', { name: 'Write a post' }).click()
    await expect(page.getByText('My first post')).toBeVisible()
    await expect(page.getByText('No posts yet')).toHaveCount(0)
  },
  async (page) => {
    await page.getByRole('button', { name: 'Delete all posts' }).click()
    await expect(page.getByText('No posts yet')).toBeVisible()
  },
]
