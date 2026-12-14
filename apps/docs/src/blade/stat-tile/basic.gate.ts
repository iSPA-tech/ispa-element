import { expect, type Page } from '@playwright/test'

// The button tile is a real button: it takes a click and attributes from the page.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.getByRole('button', { name: /Opens a panel/ }).click()
    await expect(page.getByTestId('opened')).toHaveText('Panel opened: 1')
  },
]
