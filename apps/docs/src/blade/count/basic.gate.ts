import { expect, type Page } from '@playwright/test'

// Changes the values, clears one, then scrolls to the number below the fold.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.getByRole('button', { name: 'Add sales' }).click()
    await expect(page.getByTestId('orders').locator('[data-part="value"]')).toHaveText('1,625')
    // Assistive technology gets the final odometer value.
    await expect(page.getByTestId('visitors').locator('[data-part="final-text"]')).toHaveText('1,390')
  },
  async (page) => {
    await page.getByRole('button', { name: 'Clear orders' }).click()
    await expect(page.getByTestId('orders')).toHaveText('—')
  },
  async (page) => {
    await page.getByRole('button', { name: 'Reset' }).click()
    await expect(page.getByTestId('orders').locator('[data-part="value"]')).toHaveText('1,280')
  },
  async (page) => {
    await page.getByTestId('entrance').scrollIntoViewIfNeeded()
    await expect(page.getByTestId('entrance').locator('[data-part="value"]')).toHaveText('36,500')
  },
]
