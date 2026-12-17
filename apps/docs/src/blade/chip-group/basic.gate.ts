import { expect, type Page } from '@playwright/test'

export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    // With script off a GET form still sends the chosen chips: type[]=a&type[]=b for a multiple group, one value for a single one.
    const bare = await page.context().browser()!.newContext({ javaScriptEnabled: false })
    const plain = await bare.newPage()
    let sent = ''
    await plain.route('**/search?*', (route) => {
      sent = new URL(route.request().url()).search
      return route.fulfill({ status: 200, contentType: 'text/html', body: '<p>ok</p>' })
    })
    await plain.goto(page.url())
    await plain.getByText('Đài Đức Mẹ').click()
    await plain.getByText('Tên A-Z').click()
    await plain.getByRole('button', { name: 'Lọc' }).click()
    await expect.poll(() => sent).toBe('?type%5B%5D=church&type%5B%5D=shrine&sort=name')
    await bare.close()
  },
  async (page) => {
    await page.getByText('Đài Đức Mẹ').click()
    const query = await page.locator('form').evaluate((form) => new URLSearchParams(new FormData(form as HTMLFormElement) as unknown as Record<string, string>).toString())
    expect(query).toBe('type%5B%5D=church&type%5B%5D=shrine&sort=near')
    await expect(page.getByText('Đài Đức Mẹ').locator('xpath=ancestor::label').locator('[data-part="tick"]')).toBeVisible()
    await expect(page.getByText('Nhà nguyện').locator('xpath=ancestor::label').locator('[data-part="tick"]')).toBeHidden()
    await expect(page.getByRole('checkbox', { name: 'Nhà thờ chính tòa' })).toBeDisabled()
  },
  async (page) => {
    await page.setViewportSize({ width: 375, height: 800 })
    const bar = page.locator('[data-part="list"]').last()
    expect(await bar.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
    const heights = await page.locator('[data-part="face"]').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))
    for (const h of heights.slice(0, 4)) expect(h).toBeGreaterThanOrEqual(44)
  },
]
