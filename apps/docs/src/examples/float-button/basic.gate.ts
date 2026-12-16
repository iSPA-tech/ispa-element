import { expect, type Page } from '@playwright/test'

const stack = (page: Page) => page.locator('.i-float-button')

// Three buttons stay in the bottom corner: a link, a button and a link. The button raises its event, the links do not.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(stack(page).getByRole('link')).toHaveCount(2)
    await expect(stack(page).getByRole('link', { name: 'Call us' })).toHaveAttribute('href', 'tel:+84900000000')
    await expect(stack(page).getByRole('button', { name: 'Chat with us' })).toBeVisible()
    const box = (await stack(page).boundingBox())!
    expect(1280 - (box.x + box.width)).toBeCloseTo(16, 0)
    expect(800 - (box.y + box.height)).toBeGreaterThanOrEqual(16)
    await stack(page).getByRole('button', { name: 'Chat with us' }).click()
    await expect(page.locator('[data-part="chat-note"]')).toBeVisible()
  },
  async (page) => {
    // At 320px the stack is one 48px column against the edge and the page text stays readable beside it.
    await page.setViewportSize({ width: 320, height: 640 })
    const box = (await stack(page).boundingBox())!
    expect(box.width).toBeCloseTo(48, 0)
    expect(box.x + box.width).toBeLessThanOrEqual(320 - 16 + 1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  },
]
