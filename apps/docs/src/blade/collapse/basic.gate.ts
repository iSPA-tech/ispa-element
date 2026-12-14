import { expect, type Page } from '@playwright/test'

// The headers are `<summary>` elements of native `<details>` panels; a panel is open when its `details` has `open`.
const header = (page: Page, name: string) => page.locator('summary', { hasText: name })
const panel = (page: Page, name: string) => page.locator('details', { has: header(page, name) })

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // Enter and Space open and close; the first panel starts open.
  async (page) => {
    await expect(panel(page, 'Shipping')).toHaveJSProperty('open', true)
    await header(page, 'Shipping').focus()
    await page.keyboard.press('Enter')
    await expect(panel(page, 'Shipping')).toHaveJSProperty('open', false)
    await expect(page.getByTestId('open')).toHaveText('Open: none')
    await page.keyboard.press(' ')
    await expect(panel(page, 'Shipping')).toHaveJSProperty('open', true)
  },
  // Tab moves to the next header; several panels can be open.
  async (page) => {
    await page.keyboard.press('Tab')
    await expect(page.getByText('Ships in two days.')).toBeVisible()
    await expect(header(page, 'Billing')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('open')).toHaveText('Open: a,b')
  },
  // The accordion keeps one open, and closing it leaves none.
  async (page) => {
    await header(page, 'First').click()
    await expect(page.getByTestId('one')).toHaveText('Open: none')
    await header(page, 'Second').click()
    await header(page, 'First').click()
    await expect(panel(page, 'Second')).toHaveJSProperty('open', false)
    await expect(page.getByTestId('one')).toHaveText('Open: x')
  },
]
