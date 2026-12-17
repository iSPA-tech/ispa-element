import { expect, type Page } from '@playwright/test'

const region = (page: Page) => page.getByRole('region', { name: 'Latest news' })
const track = (page: Page) => region(page).locator('[data-part="track"]')
const button = (page: Page) => region(page).locator('[data-part="pause-button"]')

// The button name changes with the state, so it is found by its part.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    if (!(await button(page).isVisible())) {
      // Reduced motion: no loop, one copy, no pause button; the strip scrolls by hand and takes focus.
      await expect(region(page).locator('[data-part="copy"]')).toHaveCount(1)
      await expect(button(page)).toBeHidden()
      await expect(region(page).locator('[data-part="viewport"]')).toHaveAttribute('tabindex', '0')
      return
    }
    // The loop runs, and each item is met once: the second copy is hidden from assistive technology and Tab.
    await expect(region(page).locator('[data-part="copy"]')).toHaveCount(2)
    await expect(track(page)).toHaveCSS('animation-play-state', 'running')
    await expect(region(page).getByRole('link')).toHaveCount(3)
    // Tab into the track: focus on a link pauses the loop; leaving it lets the loop run again.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
    await page.keyboard.press('Tab')
    await expect(region(page).getByRole('link').first()).toBeFocused()
    await expect(track(page)).toHaveCSS('animation-play-state', 'paused')
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
    await expect(track(page)).toHaveCSS('animation-play-state', 'running')
  },
  async (page) => {
    if (!(await button(page).isVisible())) return
    // The pause button stops and starts the loop; the pointer over the line stops it too.
    await button(page).click()
    await expect(region(page)).toHaveAttribute('data-paused', 'true')
    await expect(track(page)).toHaveCSS('animation-play-state', 'paused')
    await expect(button(page)).toHaveAttribute('aria-label', 'Play')
    await button(page).click()
    await expect(region(page)).toHaveAttribute('data-paused', 'false')
    await page.mouse.move(0, 400)
    await expect(track(page)).toHaveCSS('animation-play-state', 'running')
    await region(page).locator('[data-part="viewport"]').hover()
    await expect(track(page)).toHaveCSS('animation-play-state', 'paused')
  },
]
