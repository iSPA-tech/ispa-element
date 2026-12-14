import { expect, type Page } from '@playwright/test'

// Loads the content, then goes back to loading: the skeleton must appear without motion under reduced motion.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await expect(page.getByRole('status').first()).toHaveAttribute('aria-busy', 'true')
    await page.getByRole('button', { name: 'Show the content' }).click()
    await expect(page.getByText('The quarterly report is ready.')).toBeVisible()
    await expect(page.getByText('Trang Nguyen')).toBeVisible()
  },
  async (page) => {
    await page.getByRole('button', { name: 'Show the skeleton' }).click()
    await expect(page.getByText('The quarterly report is ready.')).toHaveCount(0)
  },
]
