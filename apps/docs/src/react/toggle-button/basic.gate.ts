import { expect, type Page } from '@playwright/test'

export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    // The count is part of the name and changes with the press, so the button is found by position.
    const like = page.locator('.ispa-toggle-button').first()
    await expect(like).toHaveAttribute('aria-pressed', 'false')
    await like.click()
    await expect(like).toHaveAttribute('aria-pressed', 'true')
    // Only the expressive preset bursts, and never under reduced motion.
    const bursts = await page.evaluate(() => {
      const dot = document.querySelector('.ispa-toggle-button [data-part="burst"]')!
      return getComputedStyle(dot).animationName === 'toggle-burst'
    })
    const expressive = await page.evaluate(() => document.documentElement.dataset.motion === 'expressive')
    const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
    expect(bursts).toBe(expressive && !reduced)
    await expect(like.locator('[data-part="count"]')).toHaveText('129')
    await like.click()
    await expect(like).toHaveAttribute('aria-pressed', 'false')
    await expect(like.locator('[data-part="count"]')).toHaveText('128')
    // The label is the same in both states.
    await expect(like.locator('[data-part="label"]')).toHaveText('Like')
  },
]
