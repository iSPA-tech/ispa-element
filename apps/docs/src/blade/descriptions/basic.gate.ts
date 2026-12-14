import { expect, type Page } from '@playwright/test'

const plain = (page: Page) => page.locator('section').first().locator('dl')
const items = (page: Page) => plain(page).locator('> div')

// The columns are CSS: count the distinct rows the items sit on.
const rowsOf = (page: Page) => items(page).evaluateAll((els) => new Set(els.map((el) => Math.round(el.getBoundingClientRect().top))).size)

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // Responsive columns: 3 at 1280px (5 items, the 4th spans 2 and the 5th fills), 2 at 700px, 1 at 400px.
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect.poll(() => rowsOf(page)).toBe(2)
    await page.setViewportSize({ width: 700, height: 800 })
    await expect.poll(() => rowsOf(page)).toBe(3)
    await page.setViewportSize({ width: 400, height: 800 })
    await expect.poll(() => rowsOf(page)).toBe(5)
  },
  // The bordered list is a real table (a numeric column): each label is a row header, and the value is its cell.
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    const table = page.locator('section').nth(1).locator('table')
    await expect(table.getByRole('rowheader', { name: 'Plan' })).toBeVisible()
    await expect(table.getByRole('rowheader')).toHaveCount(3)
    await expect(table.getByRole('cell', { name: 'Pro' })).toBeVisible()
    // One label column: the first label of every row starts at the same x and has the same width.
    const labels = await table.locator('tr > th:first-child').evaluateAll((els) => els.map((el) => [Math.round(el.getBoundingClientRect().x), Math.round(el.getBoundingClientRect().width)]))
    expect(new Set(labels.map(([x]) => x)).size).toBe(1)
    expect(new Set(labels.map(([, width]) => width)).size).toBe(1)
    // Small size: a row is 37px high (36px of cell plus the 1px line).
    const rows = await table.locator('tr').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().height)))
    expect(rows[0]).toBe(37)
  },
]
