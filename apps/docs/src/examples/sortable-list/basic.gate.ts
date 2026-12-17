import { createRequire } from 'node:module'
import path from 'node:path'
import { expect, type Page } from '@playwright/test'

const list = (page: Page) => page.locator('.i-sortable-list')
const handle = (page: Page, label: string) => list(page).getByRole('button', { name: `Move ${label}` })
const live = (page: Page) => list(page).locator('[data-part="live"]')
const order = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.i-sortable-list li')].map((li) => li.dataset.key))
// A form post sends the hidden inputs in DOM order (Blade only: the Vue example has no form).
const posted = (page: Page) => page.evaluate(() => {
  const form = document.querySelector('form')
  return form ? new FormData(form).getAll('order[]') : null
})

// The example folder cannot see the gate's own packages, so axe is loaded from the gate package.
async function axeViolations(page: Page) {
  const require = createRequire(path.resolve(import.meta.dirname, '../../../../../packages/gate/package.json'))
  const AxeBuilder = require('@axe-core/playwright').default as new (options: { page: Page }) => { analyze: () => Promise<{ violations: Array<{ id: string; impact?: string | null }> }> }
  // Items slide into place; colour contrast is only meaningful once they have settled.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'))
  const { violations } = await new AxeBuilder({ page }).analyze()
  return violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)
}

export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    // Pick up, move down, drop: one step announced at a time, and the focus stays on the moved handle.
    await page.setViewportSize({ width: 1280, height: 800 })
    await handle(page, 'Mass times').focus()
    await page.keyboard.press('Space')
    await expect(handle(page, 'Mass times')).toHaveAttribute('aria-pressed', 'true')
    await expect(live(page)).toHaveText('Mass times picked up, position 1 of 4.')
    await page.keyboard.press('ArrowDown')
    await expect(live(page)).toHaveText('Mass times, position 2 of 4.')
    await expect(handle(page, 'Mass times')).toBeFocused()
    // Axe is clean while an item is held.
    expect(await axeViolations(page)).toEqual([])
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(live(page)).toHaveText('Mass times dropped at position 3 of 4.')
    await expect(handle(page, 'Mass times')).toBeFocused()
    await expect(handle(page, 'Mass times')).toHaveAttribute('aria-pressed', 'false')
    expect(await order(page)).toEqual(['feasts', 'contact', 'mass', 'map'])
    // A form post sends the new order.
    const sent = await posted(page)
    if (sent) expect(sent).toEqual(['feasts', 'contact', 'mass', 'map'])
  },
  async (page) => {
    // Escape puts the item back; Home and End jump.
    await handle(page, 'Map and directions').focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Home')
    expect((await order(page))[0]).toBe('map')
    await page.keyboard.press('Escape')
    await expect(live(page)).toHaveText(/^Move cancelled\. Map and directions is back at position 4\.$/)
    expect((await order(page)).at(-1)).toBe('map')
    await expect(handle(page, 'Map and directions')).toBeFocused()
  },
  async (page) => {
    // Tab drops the held item and moves on.
    await handle(page, 'Contact').focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Tab')
    await expect(handle(page, 'Contact')).toHaveAttribute('aria-pressed', 'false')
    expect((await order(page)).indexOf('contact')).toBe(0)
  },
  async (page) => {
    // A pointer drag: the first row is dragged below the second.
    const first = await list(page).locator('li').first().boundingBox()
    const second = await list(page).locator('li').nth(1).boundingBox()
    const grip = await list(page).locator('li').first().locator('[data-part="handle"]').boundingBox()
    const start = { x: grip!.x + grip!.width / 2, y: grip!.y + grip!.height / 2 }
    const before = await order(page)
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(start.x, start.y + (first!.height + (second!.y - first!.y - first!.height)) * 1.6, { steps: 8 })
    await page.mouse.up()
    expect(await order(page)).toEqual([before[1], before[0], ...before.slice(2)])
    const sent = await posted(page)
    if (sent) expect(sent).toEqual(await order(page))
  },
  async (page) => {
    // At 320px the rows fit the screen.
    await page.setViewportSize({ width: 320, height: 700 })
    const box = await list(page).locator('li').first().boundingBox()
    expect((box?.x ?? 0) + (box?.width ?? 999)).toBeLessThanOrEqual(320)
    expect(box!.height).toBeGreaterThanOrEqual(44)
  },
]
