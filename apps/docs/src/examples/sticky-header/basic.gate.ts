import { expect, type Page } from '@playwright/test'

const header = (page: Page) => page.locator('.i-sticky-header')
const scrollTo = (page: Page, top: number) => page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top)
const bottom = (page: Page) => header(page).evaluate((el) => Math.round(el.getBoundingClientRect().bottom))

// The header hides while the page scrolls down, shows on the way up, and shows at once when keyboard focus reaches it.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(header(page)).toHaveAttribute('data-state', 'top')
    await scrollTo(page, 30)
    await expect(header(page)).toHaveAttribute('data-state', 'pinned')
    await scrollTo(page, 600)
    await expect(header(page)).toHaveAttribute('data-state', 'hidden')
    await expect.poll(() => bottom(page)).toBeLessThanOrEqual(0)
  },
  async (page) => {
    await scrollTo(page, 500)
    await expect(header(page)).toHaveAttribute('data-state', 'pinned')
    await expect.poll(() => bottom(page)).toBeGreaterThan(0)
    await scrollTo(page, 0)
    await expect(header(page)).toHaveAttribute('data-state', 'top')
  },
  async (page) => {
    await scrollTo(page, 700)
    await expect(header(page)).toHaveAttribute('data-state', 'hidden')
    await page.getByRole('link', { name: 'Acme Studio' }).focus()
    await expect(header(page)).toHaveAttribute('data-state', 'pinned')
    await expect.poll(() => bottom(page)).toBeGreaterThan(0)
    await scrollTo(page, 1100)
    await expect(header(page)).toHaveAttribute('data-state', 'pinned')
  },
]
