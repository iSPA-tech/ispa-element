import { expect, type Page } from '@playwright/test'

// The remove button tells the page, and the page removes the tag.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.getByRole('button', { name: 'Remove' }).first().click()
    await expect(page.getByTestId('tags')).toHaveText('Tags left: 2')
  },
]
