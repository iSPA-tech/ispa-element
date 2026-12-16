import { expect, type Page } from '@playwright/test'

// On a narrow screen the chips are one row that scrolls on its own; reading down the page moves the current chip into view without moving the page.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.setViewportSize({ width: 320, height: 640 })
    const links = page.locator('[data-part="link"]')
    await expect(links).toHaveCount(5)
    const strip = page.locator('[data-part="list"]')
    expect(await strip.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
    await page.evaluate(() => document.getElementById('ship')!.scrollIntoView({ behavior: 'instant', block: 'start' }))
    await expect(links.nth(4)).toHaveAttribute('aria-current', 'location')
    await expect(links.nth(0)).not.toHaveAttribute('aria-current', 'location')
    await expect.poll(() => links.nth(4).evaluate((el) => {
      const a = el.getBoundingClientRect()
      const b = el.parentElement!.closest('[data-part="list"]')!.getBoundingClientRect()
      return a.left >= b.left - 1 && a.right <= b.right + 1
    })).toBe(true)
  },
  async (page) => {
    const nav = page.locator('nav[data-layout="chips"]')
    await expect(nav).toBeVisible()
    const top = await nav.evaluate((el) => Math.round(el.getBoundingClientRect().top))
    expect(top).toBe(0)
  },
  async (page) => {
    await page.locator('[data-part="link"]').nth(1).click()
    await expect(page).toHaveURL(/#install$/)
    await expect(page.locator('[data-part="link"]').nth(1)).toHaveAttribute('aria-current', 'location')
  },
]
