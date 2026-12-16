import { expect, type Page } from '@playwright/test'

const animation = (page: Page, testid: string) => page.getByTestId(testid).locator('svg g').evaluate((el) => getComputedStyle(el).animationName)

// The text is in the page once, for readers; the ring is hidden from them. It turns only under the expressive layer and never under reduced motion.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await expect(page.getByText('Mở cửa mỗi ngày', { exact: true })).toHaveCount(1)
    await expect(page.getByTestId('badge').locator('svg')).toHaveAttribute('aria-hidden', 'true')
    await expect(page.getByTestId('badge').locator('[data-part="text"]')).toHaveText('Mở cửa mỗi ngày')
  },
  async (page) => {
    const live = await page.evaluate(() => document.documentElement.dataset.motion === 'expressive' && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    expect(await animation(page, 'badge')).toBe(live ? 'spin-slow' : 'none')
    expect(await animation(page, 'seal')).toBe(live ? 'spin-slow' : 'none')
    // speed none never turns.
    expect(await animation(page, 'still')).toBe('none')
  },
  // No ring is wider than its box at a narrow width.
  async (page) => {
    for (const testid of ['badge', 'seal', 'still']) {
      const [box, ring] = await Promise.all([page.getByTestId(testid).boundingBox(), page.getByTestId(testid).locator('svg').boundingBox()])
      expect(ring!.width).toBeLessThanOrEqual(box!.width + 0.5)
    }
  },
]
