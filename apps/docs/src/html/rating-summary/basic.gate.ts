import { expect, type Page } from '@playwright/test'

// A filter row is pressed by a click and released by a second click; the page reads the choice.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    const rows = page.locator('button.ispa-rating-summary__row')
    await expect(rows).toHaveCount(5)
    await rows.nth(1).click()
    await expect(rows.nth(1)).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByTestId('picked')).toHaveText('Showing 4-star reviews')
    await rows.nth(1).click()
    await expect(rows.nth(1)).toHaveAttribute('aria-pressed', 'false')
    await expect(page.getByTestId('picked')).toHaveText('Showing all reviews')
  },
]
