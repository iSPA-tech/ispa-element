import { expect, type Page } from '@playwright/test'

// The close button removes the tag and tells the page.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.getByRole('button', { name: 'Close' }).first().click()
    await expect(page.getByTestId('left')).toHaveText('Tags left: 2')
    await expect(page.getByText('Draft', { exact: true })).toHaveCount(0)
  },
  async (page) => {
    await page.getByRole('button', { name: 'Close' }).first().focus()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('left')).toHaveText('Tags left: 1')
  },
]
