import { expect, type Page } from '@playwright/test'

// The component's contract: no picture box moves while the pictures arrive. Shifts of other elements (the docs
// page itself changes height by 11px under reduced motion when its stylesheet lands) are not the component's.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    const shift = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let total = 0
          new PerformanceObserver((list) => {
            type Shift = { value: number; hadRecentInput: boolean; sources: Array<{ node: Element | null }> }
            for (const entry of list.getEntries() as unknown as Shift[]) {
              const mine = entry.sources.some((s) => s.node?.closest?.('.i-image'))
              if (!entry.hadRecentInput && mine) total += entry.value
            }
          }).observe({ type: 'layout-shift', buffered: true })
          setTimeout(() => resolve(total), 300)
        }),
    )
    expect(shift).toBe(0)
  },
  async (page) => {
    // The broken picture ends in the fallback, the others are loaded.
    // The server renders every fallback hidden; only the broken picture's is shown.
    await expect(page.locator('[data-part="fallback"]:visible')).toHaveText('Image unavailable')
    await expect(page.locator('[data-state="loaded"]')).toHaveCount(4)
  },
]
