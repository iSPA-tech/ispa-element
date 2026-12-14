import type { Page } from '@playwright/test'

// Turns loading on and off so the reduced-motion check sees the spinner appear.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.getByRole('button', { name: 'Publish', exact: true }).click()
  },
  async (page) => {
    await page.getByRole('button', { name: 'Cancel publishing' }).click()
  },
]
