import type { Page } from '@playwright/test'

// Removes two badges with their buttons, then restores the list.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.getByRole('button', { name: 'Remove' }).first().click()
  },
  async (page) => {
    await page.getByRole('button', { name: 'Remove' }).last().click()
  },
  async (page) => {
    await page.getByRole('button', { name: 'Restore permissions' }).click()
  },
]
