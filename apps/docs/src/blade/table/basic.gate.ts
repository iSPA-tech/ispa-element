import { expect, type Page } from '@playwright/test'

const table = (page: Page) => page.locator('.i-table').first()

// Sorting and paging are links to the same page with a query string, drawn by the server. The docs page is static, so the
// gate reads the links and the first render; selection is the one part that works in the page itself.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  // Select rows: the checkboxes post under selected[], select-all checks every row of the page and shows mixed.
  async (page) => {
    const rows = table(page).locator('[data-part="row"]')
    await rows.first().getByRole('checkbox').check()
    await expect(page.getByTestId('chosen')).toHaveText('1 selected')
    const all = table(page).locator('[data-part="select-all"]')
    await expect(all).toHaveAttribute('aria-checked', 'mixed')
    await all.check()
    await expect(page.getByTestId('chosen')).toHaveText('10 selected')
    await all.uncheck()
    await expect(page.getByTestId('chosen')).toHaveText('0 selected')
    await expect(rows.first().getByRole('checkbox')).toHaveAttribute('name', 'selected[]')
  },
  // The Members header is a link with the next order; the page links carry their page.
  async (page) => {
    const header = table(page).getByRole('columnheader', { name: 'Members' })
    await expect(header.getByRole('link')).toHaveAttribute('href', /sort=members&order=ascend/)
    await expect(table(page).getByRole('link', { name: 'Page 2', exact: true })).toHaveAttribute('href', /page=2/)
    await expect(table(page).locator('[data-part="row"]').first()).toContainText('Giáo xứ 1')
  },
]
