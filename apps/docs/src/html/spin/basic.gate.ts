import { expect, type Page } from '@playwright/test'

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // While loading, the content cannot be reached; afterwards it can.
  async (page) => {
    await expect(page.locator('.ispa-spin__content')).toHaveAttribute('aria-busy', 'true')
    await expect(page.locator('.ispa-spin__overlay')).toHaveText('Refreshing')
    await page.getByTestId('toggle').click()
    await expect(page.locator('.ispa-spin__overlay')).toHaveCount(0)
    await page.getByTestId('inside').focus()
    await expect(page.getByTestId('inside')).toBeFocused()
  },
  async (page) => {
    await page.getByTestId('toggle').click()
    await expect(page.locator('.ispa-spin__overlay')).toBeVisible()
  },
]
