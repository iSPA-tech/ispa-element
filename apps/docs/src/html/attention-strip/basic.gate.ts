import type { Page } from '@playwright/test'

// Empties the first panel (it must disappear cleanly) and fills it again.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.getByRole('button', { name: 'Handle everything' }).click()
  },
  async (page) => {
    await page.getByRole('button', { name: 'Bring the items back' }).click()
  },
]
