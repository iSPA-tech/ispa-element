import type { Page } from '@playwright/test'

// Changes two values (count-up), activates the button tile, then restores the values.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.getByRole('button', { name: 'Add a day of traffic' }).click()
  },
  async (page) => {
    await page.getByRole('button', { name: /Opens a panel/ }).click()
  },
  async (page) => {
    await page.getByRole('button', { name: 'Reset' }).click()
  },
]
