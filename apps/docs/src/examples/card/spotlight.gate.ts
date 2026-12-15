import { expect, type Page } from '@playwright/test'

const card = (page: Page, id: string) => page.getByTestId(id)

// The option never changes the card: the lit card and the plain one are the same size. The spotlight is drawn only
// under the expressive motion switch (not under reduced motion); then it fades in under the mouse and follows it.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    const [lit, plain] = await Promise.all([card(page, 'lit').boundingBox(), card(page, 'plain').boundingBox()])
    expect(Math.round(lit!.width)).toBe(Math.round(plain!.width))
    expect(Math.round(lit!.height)).toBe(Math.round(plain!.height))
    await expect(card(page, 'plain').locator('[data-part="spotlight"]')).toHaveCount(0)
    await expect(card(page, 'lit').locator('[data-part="spotlight"]')).toHaveAttribute('aria-hidden', 'true')
    await expect(card(page, 'lit').getByRole('link', { name: 'See the plans' })).toBeVisible()
  },
  async (page) => {
    const live = await page.evaluate(() => document.documentElement.dataset.motion === 'expressive' && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    const overlay = card(page, 'lit').locator('[data-part="spotlight"]')
    expect(await overlay.evaluate((el) => getComputedStyle(el).display)).toBe(live ? 'block' : 'none')
    const box = (await card(page, 'lit').boundingBox())!
    await page.mouse.move(box.x + 60, box.y + 40)
    if (live) {
      await expect.poll(() => overlay.evaluate((el) => getComputedStyle(el).opacity)).toBe('1')
      await expect.poll(() => card(page, 'lit').evaluate((el) => (el as HTMLElement).style.getPropertyValue('--x'))).toBe('60px')
      await page.mouse.move(box.x + 120, box.y + 70)
      await expect.poll(() => card(page, 'lit').evaluate((el) => (el as HTMLElement).style.getPropertyValue('--x'))).toBe('120px')
    }
    await page.mouse.move(0, 0)
  },
]
