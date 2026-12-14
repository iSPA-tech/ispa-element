import { expect, type Page } from '@playwright/test'

const header = (page: Page, name: string | RegExp) => page.getByRole('button', { name })

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // Enter and Space open and close; the first panel starts open.
  async (page) => {
    await expect(header(page, 'Shipping')).toHaveAttribute('aria-expanded', 'true')
    await header(page, 'Shipping').focus()
    await page.keyboard.press('Enter')
    await expect(header(page, 'Shipping')).toHaveAttribute('aria-expanded', 'false')
    await expect(page.getByTestId('open')).toHaveText('Open: none')
    await page.keyboard.press(' ')
    await expect(header(page, 'Shipping')).toHaveAttribute('aria-expanded', 'true')
  },
  // Tab moves to the next header; several panels can be open.
  async (page) => {
    await page.keyboard.press('Tab')
    await expect(page.getByText('Ships in two days.')).toBeVisible()
    await expect(header(page, /Billing/)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('open')).toHaveText('Open: a,b')
  },
  // The accordion keeps one open, and closing it leaves none.
  async (page) => {
    await header(page, 'First').click()
    await expect(page.getByTestId('one')).toHaveText('Open: none')
    await header(page, 'Second').click()
    await header(page, 'First').click()
    await expect(header(page, 'Second')).toHaveAttribute('aria-expanded', 'false')
    await expect(page.getByTestId('one')).toHaveText('Open: x')
  },
]
