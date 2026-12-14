import type { Page } from '@playwright/test'

// Dismisses the alert and brings it back.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.getByRole('button', { name: 'Dismiss' }).click()
  },
  async (page) => {
    await page.getByRole('button', { name: 'Show the message again' }).click()
  },
]
