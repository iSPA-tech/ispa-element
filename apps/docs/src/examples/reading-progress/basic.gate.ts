import { expect, type Page } from '@playwright/test'

const filled = (page: Page) =>
  page.locator('[data-part="bar"]').evaluate((el) => {
    const m = new DOMMatrix(getComputedStyle(el).transform)
    return Math.round(m.a * 100) / 100
  })

// The bar is empty at the top of the article, half full in the middle and full at its end.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(page.locator('.i-reading-progress')).toHaveAttribute('aria-hidden', 'true')
    expect(await filled(page)).toBe(0)
    await page.evaluate(() => {
      const article = document.getElementById('story')!
      const top = article.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top: top + (article.offsetHeight - window.innerHeight) / 2, behavior: 'instant' })
    })
    await expect.poll(() => filled(page)).toBeCloseTo(0.5, 1)
  },
  async (page) => {
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
    await expect.poll(() => filled(page)).toBe(1)
  },
]
