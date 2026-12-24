import type { Page } from '@playwright/test'

// Changes the values, then clears one, so the checks see a count-up start and a null value.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.getByRole('button', { name: 'Add sales' }).click()
  },
  async (page) => {
    await page.getByRole('button', { name: 'Clear orders' }).click()
  },
  async (page) => {
    await page.getByRole('button', { name: 'Reset' }).click()
  },
]
