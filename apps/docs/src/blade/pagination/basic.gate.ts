import { expect, type Page } from '@playwright/test'

const nav = (page: Page) => page.getByRole('navigation', { name: 'Pagination' }).first()

// The pages are links to the same page with `?page=N`, drawn by the server from the request. The docs page is static,
// so the gate reads the links and the first page the server drew; a controller test covers the round trip.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  // A page link carries its page in the address; the current page is marked and is not a link.
  async (page) => {
    await expect(nav(page).getByRole('link', { name: 'Page 3', exact: true })).toHaveAttribute('href', /page=3/)
    await expect(nav(page).getByText('1', { exact: true }).first()).toHaveAttribute('aria-current', 'page')
    await expect(page.getByTestId('log')).toHaveText('Page 1, 10 per page')
  },
  // The jump link moves five pages; the last page stays in the list.
  async (page) => {
    await expect(nav(page).getByRole('link', { name: 'Next 5 pages' })).toHaveAttribute('href', /page=6/)
    await expect(nav(page).getByRole('link', { name: 'Page 50', exact: true })).toBeVisible()
  },
  // The size select is a native select in a GET form and keeps the other parameters.
  async (page) => {
    const size = nav(page).getByRole('combobox', { name: 'Page size' })
    await expect(size).toHaveValue('10')
    await expect(size.locator('xpath=ancestor::form')).toHaveAttribute('method', /get/i)
  },
]
