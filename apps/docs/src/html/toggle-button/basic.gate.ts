import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: a press toggles the button, and the page keeps the number. */
export const gateActions = [
  async (page: Page) => {
    const like = page.getByTestId('like')
    await expect(like).toHaveAttribute('aria-pressed', 'false')
    await like.click()
    await expect(like).toHaveAttribute('aria-pressed', 'true')
    // Only the expressive preset bursts, and never under reduced motion.
    const [bursts, expected] = await page.evaluate(() => [
      getComputedStyle(document.querySelector('.ispa-toggle-button__burst')!).animationName !== 'none',
      document.documentElement.dataset.motion === 'expressive' && !matchMedia('(prefers-reduced-motion: reduce)').matches,
    ])
    expect(bursts).toBe(expected)
    await expect(like.locator('.ispa-toggle-button__count')).toHaveText('129')
    await page.keyboard.press('Space')
    await expect(like).toHaveAttribute('aria-pressed', 'false')
    await expect(like.locator('.ispa-toggle-button__count')).toHaveText('128')
  },
]
