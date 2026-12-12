import { expect, type Page } from '@playwright/test'

// A click on the state text toggles the switch; a switch named by its title toggles with the pointer.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.getByText('Repeat this event').click()
    await expect(page.getByRole('switch', { name: 'Repeat this event' })).toHaveAttribute('aria-checked', 'true')
  },
  async (page) => {
    const digest = page.getByRole('switch', { name: 'Weekly digest' })
    await digest.click()
    await expect(digest).toHaveAttribute('aria-checked', 'true')
  },
]
