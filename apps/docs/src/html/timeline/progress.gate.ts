import { expect, type Page } from '@playwright/test'

const items = (page: Page) => page.getByTestId('timeline').locator('> li')
const states = (page: Page) => items(page).evaluateAll((list) => list.map((li) => (li as HTMLElement).dataset.state))
const live = (page: Page) => page.evaluate(() => document.documentElement.dataset.motion === 'expressive' && !matchMedia('(prefers-reduced-motion: reduce)').matches)

// The scroll drives the lit items only under the expressive motion switch (not under reduced motion);
// everywhere else every item is lit and the line is full, so nothing is hidden.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  // At the top the timeline is below the middle of the screen: nothing is lit when live, everything otherwise.
  async (page) => {
    await page.evaluate(() => window.scrollTo(0, 0))
    const on = await live(page)
    await expect.poll(() => states(page)).toEqual(Array(4).fill(on ? 'idle' : 'lit'))
    await expect(page.getByTestId('timeline').locator('.ispa-timeline-item__line-fill')).toHaveCount(4)
  },
  // Scrolled to the end every item is lit and the lines are full.
  async (page) => {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await expect.poll(() => states(page)).toEqual(Array(4).fill('lit'))
    const fills = await page.getByTestId('timeline').locator('.ispa-timeline-item__line-fill').evaluateAll((list) => list.map((el) => getComputedStyle(el).scale))
    expect(fills.every((s) => s === 'none' || s === '1' || s === '1 1')).toBe(true)
  },
  // Back at the top the items go back to idle when live.
  async (page) => {
    await page.evaluate(() => window.scrollTo(0, 0))
    const on = await live(page)
    await expect.poll(() => states(page)).toEqual(Array(4).fill(on ? 'idle' : 'lit'))
  },
]
