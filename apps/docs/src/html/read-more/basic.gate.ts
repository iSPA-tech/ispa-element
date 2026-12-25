import { expect, type Page } from '@playwright/test'

const long = (page: Page) => page.locator('ispa-read-more', { hasText: 'Lan Anh' })
const short = (page: Page) => page.locator('ispa-read-more', { hasText: 'Open every day' })

/** The long text is cut and has a button; the short one fits and has none. Closing puts the clamp back. */
export const gateActions = [
  async (page: Page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(short(page).locator('button:visible')).toHaveCount(0)
    const body = long(page).locator('.ispa-read-more__body')
    const button = long(page).getByRole('button')
    await expect(button).toHaveAccessibleName('Read more')
    const cut = (await body.boundingBox())!.height
    await button.focus()
    await page.keyboard.press('Enter')
    await expect(button).toHaveAccessibleName('Show less')
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(button).toBeFocused()
    expect((await body.boundingBox())!.height).toBeGreaterThan(cut)
    await page.keyboard.press('Space')
    await expect(button).toHaveAccessibleName('Read more')
    expect((await body.boundingBox())!.height).toBeCloseTo(cut, 0)
  },
  async (page: Page) => {
    await page.setViewportSize({ width: 320, height: 700 })
    await expect(long(page).getByRole('button', { name: 'Read more' })).toBeVisible()
    await expect(short(page).locator('button:visible')).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  },
]
