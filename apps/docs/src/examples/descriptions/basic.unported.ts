// The gate actions from before the December 2026 design review, for the packages that do not have its behaviour yet: see ../gate-review.ts.
import { expect, type Page } from '@playwright/test'

const plainRows = (page: Page) => page.locator('section').first().locator('tr')

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // Responsive columns: 3 at 1280px (5 items, the 4th spans 2 and the 5th fills), 2 at 700px, 1 at 400px.
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(plainRows(page)).toHaveCount(2)
    await page.setViewportSize({ width: 700, height: 800 })
    await expect(plainRows(page)).toHaveCount(3)
    await page.setViewportSize({ width: 400, height: 800 })
    await expect(plainRows(page)).toHaveCount(5)
  },
  // The bordered list is a real table: each label is a row header, and the value is its cell.
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    const table = page.locator('section').nth(1).locator('table')
    await expect(table.getByRole('rowheader', { name: 'Plan' })).toBeVisible()
    await expect(table.getByRole('rowheader')).toHaveCount(3)
    await expect(table.getByRole('cell', { name: 'Pro' })).toBeVisible()
  },
]
