import { expect, type Page } from '@playwright/test'

const button = (page: Page, id: string) => page.getByTestId(id)

// The option never changes the button: the glowing one and the plain one are the same size, and a disabled one has no
// glow. The ring is drawn under the look switch and turns under the motion switch (not under reduced motion).
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    const [lit, plain] = await Promise.all([button(page, 'lit').boundingBox(), button(page, 'plain').boundingBox()])
    expect(Math.round(lit!.width)).toBe(Math.round(plain!.width))
    expect(Math.round(lit!.height)).toBe(Math.round(plain!.height))
    await expect(button(page, 'plain').locator('[data-part="glow"]')).toHaveCount(0)
    await expect(button(page, 'disabled').locator('[data-part="glow"]')).toHaveCount(0)
    await expect(button(page, 'lit').locator('[data-part="glow"]')).toHaveAttribute('aria-hidden', 'true')
    await expect(page.getByRole('button', { name: 'Start free' })).toHaveCount(3)
  },
  async (page) => {
    const state = await page.evaluate(() => ({
      look: document.documentElement.dataset.look === 'expressive',
      motion: document.documentElement.dataset.motion === 'expressive' && !matchMedia('(prefers-reduced-motion: reduce)').matches,
    }))
    const ring = button(page, 'lit').locator('[data-part="glow"]')
    const sweep = button(page, 'lit').locator('[data-part="glow-sweep"]')
    expect(await ring.evaluate((el) => getComputedStyle(el).display)).toBe(state.look ? 'block' : 'none')
    expect(await sweep.evaluate((el) => getComputedStyle(el).animationName)).toBe(state.motion ? 'spin-slow' : 'none')
    // The ring sits outside the button, so the pointer lands on the button itself.
    expect(await ring.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none')
  },
]
