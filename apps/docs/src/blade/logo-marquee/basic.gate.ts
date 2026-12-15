import { expect, type Page } from '@playwright/test'

// The loop has a pause control; under reduced motion the loop is off and the control is not shown, the grid is.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    const region = page.getByRole('region', { name: 'Our partners' })
    const button = region.getByRole('button')
    if (await button.isVisible()) {
      await button.click()
      await expect(region).toHaveAttribute('data-paused', 'true')
      await expect(button).toHaveAttribute('aria-pressed', 'true')
      await button.click()
      await expect(region).toHaveAttribute('data-paused', 'false')
    } else {
      await expect(region.locator('[data-part="copy"]').first()).toBeVisible()
      await expect(region.locator('[data-part="copy"]').nth(1)).toBeHidden()
    }
  },
  async (page) => {
    // Each logo is met once by assistive technology: the second copy is hidden from it.
    await expect(page.getByRole('img', { name: 'Acme' })).toHaveCount(2)
  },
]
