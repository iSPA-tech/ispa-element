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
// The free space before and after the label, in px.
const sides = (target: ReturnType<Page['locator']>) =>
  target.evaluate((el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    let text = walker.nextNode()
    while (text && !text.textContent?.trim()) text = walker.nextNode()
    const range = document.createRange()
    range.selectNodeContents(text!)
    const [box, label] = [el.getBoundingClientRect(), range.getBoundingClientRect()]
    return [label.left - box.left, box.right - label.right]
  })

// Without an icon the button is as wide as its label and grows by 22px (the icon and the gap) for the spinner and the
// check. With an icon of the page the three states are the same width. The label stays, and "Done" is added for readers.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    const idle = await width(page, 'idle')
    const [before, after] = await sides(state(page, 'idle'))
    expect(Math.abs(before! - after!)).toBeLessThan(1)
    expect(Math.abs((await width(page, 'loading')) - idle - 22)).toBeLessThan(0.5)
    expect(Math.abs((await width(page, 'done')) - idle - 22)).toBeLessThan(0.5)
    const own = await width(page, 'icon-idle')
    expect(Math.abs((await width(page, 'icon-loading')) - own)).toBeLessThan(0.5)
    expect(Math.abs((await width(page, 'icon-done')) - own)).toBeLessThan(0.5)
    await expect(state(page, 'done')).toHaveAttribute('data-state', 'done')
    await expect(state(page, 'done').locator('[data-part="done-icon"]')).toBeVisible()
    await expect(state(page, 'idle').locator('[data-part="done-icon"]')).toBeHidden()
    await expect(state(page, 'done')).toContainText('Save changes')
    await expect(page.getByRole('button', { name: 'Save changes Done' })).toHaveCount(1)
  },
  // A click flashes the confirmation: the button grows for the check, then goes back to its width by itself.
  async (page) => {
    const flash = page.getByTestId('flash')
    const before = await widthOf(page, flash)
    await flash.click()
    await expect(flash).toHaveAttribute('data-state', 'done')
    expect(Math.abs((await widthOf(page, flash)) - before - 22)).toBeLessThan(0.5)
    await expect(flash).not.toHaveAttribute('data-state', 'done', { timeout: 4000 })
    expect(Math.abs((await widthOf(page, flash)) - before)).toBeLessThan(0.5)
  },
]
