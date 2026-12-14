import type { Page } from '@playwright/test'

// Swaps the series twice: the chart updates in place.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.getByRole('button', { name: 'Switch period' }).click()
  },
  async (page) => {
    await page.getByRole('button', { name: 'Switch period' }).click()
  },
]
