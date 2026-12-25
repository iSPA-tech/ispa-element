import { expect, type Page } from '@playwright/test'

const items = (page: Page) => page.locator('section').first().locator('td')
const lefts = (page: Page) => items(page).evaluateAll((els) => new Set(els.map((el) => Math.round(el.getBoundingClientRect().x))).size)

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // The page writes three columns; on a phone they stand under each other, each as wide as the list. A component hears of the new width a moment later.
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect.poll(() => lefts(page)).toBe(3)
    await page.setViewportSize({ width: 400, height: 800 })
    await expect.poll(() => lefts(page)).toBe(1)
    const [item, list] = [(await items(page).first().boundingBox())!, (await page.locator('.ispa-descriptions').first().boundingBox())!]
    expect(item.width).toBe(list.width)
    // With borders each label stands beside its value.
    const row = page.locator('section').nth(1).locator('tr').first()
    const [plan, seats] = [(await row.locator('th').nth(0).boundingBox())!, (await row.locator('th').nth(1).boundingBox())!]
    expect(seats.x).toBe(plan.x)
    expect(seats.width).toBe(plan.width)
    expect(seats.y).toBe(plan.y + plan.height)
  },
  // The bordered list is a real table at every width: each label is a row header, and the value is its cell.
  async (page) => {
    for (const width of [400, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      const table = page.locator('section').nth(1).getByRole('table')
      await expect(table.getByRole('rowheader', { name: 'Plan' })).toBeVisible()
      await expect(table.getByRole('rowheader')).toHaveCount(3)
      await expect(table.getByRole('cell', { name: 'Pro' })).toBeVisible()
    }
  },
]
