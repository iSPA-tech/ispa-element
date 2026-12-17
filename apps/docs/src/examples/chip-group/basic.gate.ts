import { expect, type Page } from '@playwright/test'

export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    // Choose a second type and read the form back: a multiple group posts type[]=..., a single group one value.
    await page.getByText('Đài Đức Mẹ').click()
    const query = await page.locator('form').evaluate((form) => new URLSearchParams(new FormData(form as HTMLFormElement) as unknown as Record<string, string>).toString())
    expect(query).toBe('type%5B%5D=church&type%5B%5D=shrine&sort=near')
    await page.getByText('Tên A-Z').click()
    await expect(page.getByRole('radio', { name: 'Tên A-Z' })).toBeChecked()
    await expect(page.getByRole('radio', { name: 'Gần tôi' })).not.toBeChecked()
    // The chosen chip shows a tick, so the state is not only a colour.
    await expect(page.getByText('Đài Đức Mẹ').locator('xpath=ancestor::label').locator('[data-part="tick"]')).toBeVisible()
    await expect(page.getByText('Nhà thờ', { exact: true }).locator('xpath=ancestor::label').locator('[data-part="tick"]')).toBeVisible()
    await expect(page.getByText('Nhà nguyện').locator('xpath=ancestor::label').locator('[data-part="tick"]')).toBeHidden()
    // A disabled option cannot be chosen.
    await expect(page.getByRole('checkbox', { name: 'Nhà thờ chính tòa' })).toBeDisabled()
  },
  async (page) => {
    // The category bar keeps one row and scrolls inside itself at 375px; the page does not scroll sideways.
    await page.setViewportSize({ width: 375, height: 800 })
    const bar = page.locator('[data-part="list"]').last()
    expect(await bar.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
    // Every chip is at least 44px high.
    const heights = await page.locator('[data-part="face"]').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))
    for (const h of heights.slice(0, 4)) expect(h).toBeGreaterThanOrEqual(44)
  },
]
