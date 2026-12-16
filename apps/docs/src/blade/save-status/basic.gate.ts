import { expect, type Page } from '@playwright/test'

// The gate freezes the clock before the page loads, so "2 minutes ago" is the same on every run.
export const gateClock = '2027-01-01T00:00:00Z'

const row = (page: Page, id: string) => page.getByTestId(id)

// Each state shows its own text. Only saved and error speak (one live region each); "Saving" is visible but hidden
// from assistive technology. Retry on the failed row tells the page.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(row(page, 'idle').getByRole('status')).toHaveText('')
    await expect(row(page, 'saving').getByText('Saving…')).toBeVisible()
    await expect(row(page, 'saving').getByText('Saving…')).toHaveAttribute('aria-hidden', 'true')
    await expect(row(page, 'saving').getByRole('status')).toHaveText('')
    await expect(row(page, 'saved').getByRole('status')).toHaveText('Saved 2 minutes ago')
    await expect(row(page, 'error').getByRole('status')).toHaveText('Could not save')
  },
  async (page) => {
    await row(page, 'error').getByRole('button', { name: 'Retry' }).click()
    await expect(row(page, 'retried')).toBeVisible()
  },
]

// A page script can drive the first one through its id.
gateActions.push(async (page) => {
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('ispa-save-status', { detail: { id: 'draft', state: 'saved' } })))
  await expect(row(page, 'idle').getByRole('status')).toHaveText('Saved')
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('ispa-save-status', { detail: { id: 'draft', state: 'idle' } })))
  await expect(row(page, 'idle').getByRole('status')).toHaveText('')
})
