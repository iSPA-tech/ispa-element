import type { Page } from '@playwright/test'

// Rolls the digits twice (the second click crosses 100,000 and adds a column), then rolls them back.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.getByRole('button', { name: 'Next reading' }).click()
  },
  async (page) => {
    await page.getByRole('button', { name: 'Reset' }).click()
  },
]
