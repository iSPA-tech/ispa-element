import { expect, type Page } from '@playwright/test'

const stack = (page: Page) => page.locator('.i-float-button')
const main = (page: Page) => stack(page).locator('[data-part="trigger"]')

// A group opens from one button, closes with Escape and returns the focus. The back-to-top button on the same side
// sits above the whole stack, never over it.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(main(page)).toHaveAttribute('aria-expanded', 'false')
    await expect(stack(page).locator('[data-part="list"]')).toHaveAttribute('inert', /^(inert)?$/)
    await main(page).click()
    await expect(stack(page).locator('[data-part="list"]')).not.toHaveAttribute('inert', /.*/)
    await expect(main(page)).toHaveAttribute('aria-expanded', 'true')
    await expect(main(page)).toHaveAccessibleName('Close')
    await expect(stack(page).getByRole('link', { name: 'Call us' })).toBeVisible()
    await expect(stack(page).getByRole('button', { name: 'Chat with us' })).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(stack(page).locator('[data-part="item"]').first()).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(main(page)).toHaveAttribute('aria-expanded', 'false')
    await expect(main(page)).toBeFocused()
    await expect(stack(page).locator('[data-part="list"]')).toHaveAttribute('inert', /^(inert)?$/)
  },
  async (page) => {
    await page.evaluate(() => window.scrollTo(0, 400))
    const back = page.getByRole('button', { name: 'Back to top' })
    await expect(back).toBeVisible()
    const above = (await back.boundingBox())!
    const below = (await stack(page).boundingBox())!
    expect(above.y + above.height).toBeLessThanOrEqual(below.y)
    expect(Math.abs(above.x + above.width - (below.x + below.width))).toBeLessThanOrEqual(4)
    // Open, the stack does not reach the back-to-top button either.
    await main(page).click()
    await expect(stack(page).getByRole('link', { name: 'Call us' })).toBeVisible()
    const topItem = (await stack(page).getByRole('link', { name: 'Zalo' }).boundingBox())!
    expect(above.y + above.height).toBeLessThanOrEqual(topItem.y)
    await page.keyboard.press('Escape')
  },
]
