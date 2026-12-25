import { expect, type Page } from '@playwright/test'

const tick = (page: Page, name: string) => page.locator('label', { has: page.getByText(name, { exact: true }) }).locator('.ispa-chip-group-item__tick')

/** Scripted actions for the gate: the form reads the chips, the chosen one has a tick, and the long row scrolls inside itself. */
export const gateActions = [
  async (page: Page) => {
    await page.getByText('Đài Đức Mẹ').click()
    await page.getByText('Tên A-Z').click()
    await expect(page.getByTestId('out')).toHaveText('church,shrine | name')
    await expect(tick(page, 'Đài Đức Mẹ')).toBeVisible()
    await expect(tick(page, 'Nhà nguyện')).toBeHidden()
    await expect(page.getByRole('checkbox', { name: 'Nhà thờ chính tòa' })).toBeDisabled()
  },
  async (page: Page) => {
    await page.setViewportSize({ width: 375, height: 800 })
    expect(await page.locator('.ispa-chip-group__list').last().evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
    const heights = await page.locator('.ispa-chip-group-item__face').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))
    for (const height of heights.slice(0, 4)) expect(height).toBeGreaterThanOrEqual(44)
  },
]
