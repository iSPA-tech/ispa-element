import { expect, type Page } from '@playwright/test'
import { reviewed } from '../gate-review.ts'
import { gateActions as unported } from './basic.unported.ts'

const plain = (page: Page) => page.locator('section').first().locator('dl')

const reviewedActions: Array<(page: Page) => Promise<void>> = [
  // Responsive columns: 3 at 1280px, 2 at 700px, 1 at 400px.
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(plain(page)).toHaveAttribute('data-columns', '3')
    await page.setViewportSize({ width: 700, height: 800 })
    await expect(plain(page)).toHaveAttribute('data-columns', '2')
    await page.setViewportSize({ width: 400, height: 800 })
    await expect(plain(page)).toHaveAttribute('data-columns', '1')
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

export const gateActions = reviewed ? reviewedActions : unported
