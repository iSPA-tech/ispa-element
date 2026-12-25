import type { Page } from '@playwright/test'

// Leaves the loading state and enters it again.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.getByRole('button', { name: 'Show figures' }).click()
  },
  async (page) => {
    await page.getByRole('button', { name: 'Show loading state' }).click()
  },
]
