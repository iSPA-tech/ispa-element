import { expect, type Page } from '@playwright/test'

const plain = (page: Page) => page.locator('section').first().locator('dl')
const items = (page: Page) => plain(page).locator('> div')

// The columns are CSS: count the distinct rows the items sit on.
const rowsOf = (page: Page) => items(page).evaluateAll((els) => new Set(els.map((el) => Math.round(el.getBoundingClientRect().top))).size)

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // Responsive columns: 3 at 1280px (5 items, the 4th spans 2 and the 5th fills), 2 at 700px, 1 at 400px.
  // At 700px the item with span 2 does not fit next to the phone number, so it starts a row of its own (the Vue list
  // shrinks it to one column instead): 4 rows.
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect.poll(() => rowsOf(page)).toBe(2)
    await page.setViewportSize({ width: 700, height: 800 })
    await expect.poll(() => rowsOf(page)).toBe(4)
    await page.setViewportSize({ width: 400, height: 800 })
    await expect.poll(() => rowsOf(page)).toBe(5)
  },
  // The bordered list is a definition list: each label is a term, and the value is its description.
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    const list = page.locator('section').nth(1).locator('dl')
    await expect(list.locator('dt')).toHaveCount(3)
    await expect(list.locator('dt', { hasText: 'Plan' })).toBeVisible()
    await expect(list.locator('dd', { hasText: 'Pro' })).toBeVisible()
  },
]
