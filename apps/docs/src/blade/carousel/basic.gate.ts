import { expect, type Page } from '@playwright/test'

const region = (page: Page, name: string) => page.getByRole('region', { name })

// Arrows, dots, the keyboard on the strip, and the pause button (hidden under reduced motion, where nothing runs).
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    const gallery = region(page, 'Gallery')
    await gallery.getByRole('button', { name: 'Next slide' }).click()
    await expect(gallery.getByRole('button', { name: 'Go to slide 2' })).toHaveAttribute('aria-current', 'true')
    await gallery.getByRole('button', { name: 'Go to slide 3' }).click()
    await expect(gallery.getByRole('button', { name: 'Go to slide 3' })).toHaveAttribute('aria-current', 'true')
    // With loop, next from the last slide wraps to the first.
    await gallery.getByRole('button', { name: 'Next slide' }).click()
    await expect(gallery.getByRole('button', { name: 'Go to slide 1' })).toHaveAttribute('aria-current', 'true')
  },
  async (page) => {
    const cards = region(page, 'Cards')
    await cards.locator('[data-part="viewport"]').focus()
    await page.keyboard.press('ArrowRight')
    await expect(cards.getByRole('button', { name: 'Go to slide 2' })).toHaveAttribute('aria-current', 'true')
    await page.keyboard.press('End')
    // Several cards are in view, so there are fewer positions than cards: one dot for each.
    const dots = cards.getByRole('button', { name: /^Go to slide/ })
    expect(await dots.count()).toBeLessThan(6)
    await expect(dots.last()).toHaveAttribute('aria-current', 'true')
  },
  async (page) => {
    const highlights = region(page, 'Highlights')
    const pause = highlights.locator('[data-part="pause"]')
    if (await pause.isVisible()) {
      await expect(pause).toHaveAccessibleName('Pause autoplay')
      await pause.click()
      await expect(pause).toHaveAccessibleName('Start autoplay')
    }
  },
]
