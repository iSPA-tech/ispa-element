import { expect, type Page } from '@playwright/test'

const loadingCard = (page: Page) => page.getByTestId('card').filter({ hasText: 'Loading' })

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // The title bar shows for a title, a slot extra and a plain extra; the card without either has only a body.
  async (page) => {
    await expect(page.locator('[data-testid="card"] [data-part="head"]')).toHaveCount(3)
    await expect(page.getByText('Plain extra')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Edit' })).toBeVisible()
  },
  // Footprints: the default bar is 56px high, the small bar 38px.
  async (page) => {
    const heights = await page.locator('[data-testid="card"] [data-part="head"]').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().height)))
    expect(heights).toEqual([56, 38, 56])
  },
  // Loading shows skeleton lines and hides the content; toggling brings the content back.
  async (page) => {
    const card = loadingCard(page)
    await expect(card).toHaveAttribute('aria-busy', 'true')
    await expect(page.getByText('Loaded content.')).toHaveCount(0)
    await page.getByRole('button', { name: 'Toggle loading' }).click()
    await expect(card).not.toHaveAttribute('aria-busy', 'true')
    await expect(page.getByText('Loaded content.')).toBeVisible()
  },
]
