import { expect, type Page } from '@playwright/test'

export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    // The desktop gate browser is "other": both links are neutral and the QR block is on screen.
    await page.setViewportSize({ width: 1280, height: 800 })
    const full = page.getByTestId('full')
    await expect(full.locator('[data-part="qr"]')).toBeVisible()
    await expect(full.getByRole('group', { name: 'Download Parish Companion' })).toBeVisible()
    await expect(full.getByRole('link', { name: 'Download on the App Store, Parish Companion' })).toBeVisible()
    await expect(full.getByRole('link', { name: 'Get it on Google Play, Parish Companion' })).toBeVisible()
    await expect(page.getByTestId('android-only').getByRole('link')).toHaveCount(1)
    await expect(page.getByTestId('badge').getByText('Badge from the site')).toBeVisible()
  },
  async (page) => {
    // A phone width shows no QR block.
    await page.setViewportSize({ width: 375, height: 800 })
    await expect(page.getByTestId('full').locator('[data-part="qr"]')).toBeHidden()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
  },
  async (page) => {
    // The platform swaps colours only: the box of each link is the same before and after the platform is set.
    await page.setViewportSize({ width: 1280, height: 800 })
    const root = page.getByTestId('full')
    const boxes = () => root.locator('a').evaluateAll((els) => els.map((el) => JSON.stringify(el.getBoundingClientRect())))
    const before = await root.evaluate((el) => {
      const was = el.getAttribute('data-platform')
      el.removeAttribute('data-platform')
      return was
    })
    const neutral = await boxes()
    const rootBox = await root.evaluate((el) => JSON.stringify(el.getBoundingClientRect()))
    for (const platform of ['ios', 'android']) {
      await root.evaluate((el, p) => el.setAttribute('data-platform', p), platform)
      expect(await boxes()).toEqual(neutral)
      expect(await root.evaluate((el) => JSON.stringify(el.getBoundingClientRect()))).toEqual(rootBox)
      const link = root.locator(`[data-store="${platform}"]`)
      const other = root.locator(`[data-store="${platform === 'ios' ? 'android' : 'ios'}"]`)
      await expect
        .poll(async () => (await link.evaluate((el) => getComputedStyle(el).backgroundColor)) !== (await other.evaluate((el) => getComputedStyle(el).backgroundColor)))
        .toBe(true)
    }
    if (before) await root.evaluate((el, p) => el.setAttribute('data-platform', p), before)
  },
]
