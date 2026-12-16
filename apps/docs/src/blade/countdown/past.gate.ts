import { expect, type Page } from '@playwright/test'

// The gate freezes the clock before the page loads, so the numbers and the date are the same on every run.
export const gateClock = '2027-01-01T00:00:00Z'

// A target in the past shows the ended state at once, with no numbers.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    const timer = page.getByRole('timer', { name: 'Sale ended' })
    await expect(timer).toHaveAttribute('data-state', 'ended')
    await expect(timer.locator('[data-part="ended"]')).toBeVisible()
    await expect(timer.locator('[data-part="ended"]')).toHaveText('Ended')
    await expect(timer.locator('[data-part="value"]').first()).not.toBeVisible()
  },
]
