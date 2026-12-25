import { expect, type Page } from '@playwright/test'

/** The cart changes, and the theme tells of it with the event of Shopify. */
const change = (total: number, away: string) => async (page: Page) => {
  await page.route('**/cart.js', (route) => route.fulfill({ json: { total_price: total } }))
  await page.evaluate(() => document.dispatchEvent(Object.assign(new Event('shopify:cart:lines-update', { bubbles: true }), { promise: Promise.resolve() })))
  await expect(page.getByText(away)).toBeVisible()
  await expect(page.locator('p:visible')).toHaveCount(1)
}
export const gateActions = {
  basic: [
    change(4000, 'Add $10.00 more for free shipping.'),
    async (page: Page) => expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '80'),
    change(9000, 'Your order ships free.'),
    async (page: Page) => expect(page.getByRole('progressbar')).toHaveClass(/--success/),
    change(1000, 'Add $40.00 more for free shipping.'),
  ],
}
