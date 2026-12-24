import { expect, type Page } from '@playwright/test'

// The value counts to its new number; the final text is what ends up on the page.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await expect(page.getByTestId('orders').locator('.ispa-statistic__value').first()).toHaveText('1,280')
    await page.getByTestId('add').click()
    await expect(page.getByTestId('orders').locator('.ispa-statistic__value').first()).toHaveText('1,625')
  },
  async (page) => {
    await page.getByRole('button', { name: 'Reset' }).click()
    await expect(page.getByTestId('orders').locator('.ispa-statistic__value').first()).toHaveText('1,280')
  },
]
