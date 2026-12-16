import { expect, type Page } from '@playwright/test'

const state = (page: Page, name: string) => page.locator(`[data-state-name="${name}"]`)
// The width in px, once the web fonts are in and the transitions of the button (`transition-all` runs on first paint)
// have ended, so neither is read as a change of the button. The spinner turns without end and is left alone.
const widthOf = async (page: Page, target: ReturnType<Page['locator']>) => {
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => undefined)))
  })
  return (await target.boundingBox())!.width
}
const width = (page: Page, name: string) => widthOf(page, state(page, name))

// Idle, loading and done are the same width. The check replaces the icon, the label stays, and "Done" is added for readers.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    const idle = await width(page, 'idle')
    expect(Math.abs((await width(page, 'loading')) - idle)).toBeLessThan(0.5)
    expect(Math.abs((await width(page, 'done')) - idle)).toBeLessThan(0.5)
    await expect(state(page, 'done')).toHaveAttribute('data-state', 'done')
    await expect(state(page, 'done').locator('[data-part="done-icon"]')).toBeVisible()
    await expect(state(page, 'idle').locator('[data-part="done-icon"]')).toBeHidden()
    await expect(state(page, 'done')).toContainText('Lưu thay đổi')
    await expect(page.getByRole('button', { name: 'Lưu thay đổi Done' })).toHaveCount(1)
  },
  // A click flashes the confirmation and the button goes back by itself, at the same width throughout.
  async (page) => {
    const flash = page.getByTestId('flash')
    const before = await widthOf(page, flash)
    await flash.click()
    await expect(flash).toHaveAttribute('data-state', 'done')
    expect(Math.abs((await widthOf(page, flash)) - before)).toBeLessThan(0.5)
    await expect(flash).not.toHaveAttribute('data-state', 'done', { timeout: 4000 })
    expect(Math.abs((await widthOf(page, flash)) - before)).toBeLessThan(0.5)
  },
]
