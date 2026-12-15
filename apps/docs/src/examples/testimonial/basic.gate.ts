import { expect, type Page } from '@playwright/test'

export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    // The quote is real text, and the structured data is valid JSON with the review.
    await expect(page.locator('figure').first().locator('blockquote')).toContainText('It cut our reporting time in half')
    const raw = await page.locator('script[type="application/ld+json"]').first().textContent()
    expect(JSON.parse(raw ?? '{}')['@type']).toBe('Review')
  },
  async (page) => {
    // Inside a carousel the cards move with the arrows.
    const reviews = page.getByRole('region', { name: 'Reviews' })
    await reviews.getByRole('button', { name: 'Next slide' }).click()
    await expect(reviews.getByRole('button', { name: 'Go to slide 2' })).toHaveAttribute('aria-current', 'true')
  },
]
