import { expect, type Page } from '@playwright/test'

const button = (page: Page) => page.locator('.i-back-to-top')

// A tall page: the button is hidden at the top, shows once the visitor has scrolled, the ring follows the scroll,
// and a press takes the page and the keyboard focus back to the top.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(button(page)).toHaveAttribute('data-state', 'hidden')
    await expect(button(page)).toHaveAttribute('aria-hidden', 'true')
    await page.evaluate(() => window.scrollTo({ top: 1200, behavior: 'instant' }))
    await expect(button(page)).toHaveAttribute('data-state', 'shown')
    await expect(button(page)).not.toHaveAttribute('aria-hidden', 'true')
    const offset = () => button(page).locator('[data-part="ring-bar"]').evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset))
    await expect.poll(offset).toBeGreaterThan(0)
    await expect.poll(offset).toBeLessThan(100)
  },
  async (page) => {
    await page.getByRole('button', { name: 'Back to top' }).click()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
    await expect(button(page)).toHaveAttribute('data-state', 'hidden')
    // The focus is at the top of the content, so the next Tab reaches its first control.
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Jump to the end' })).toBeFocused()
  },
  async (page) => {
    await page.evaluate(() => window.scrollTo({ top: 1200, behavior: 'instant' }))
    await expect(button(page)).toHaveAttribute('data-state', 'shown')
  },
]
