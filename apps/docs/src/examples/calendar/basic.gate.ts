import { createRequire } from 'node:module'
import path from 'node:path'
import { expect, type Page } from '@playwright/test'

const calendar = (page: Page) => page.locator('.i-calendar').first()
const date = (page: Page, d: string) => calendar(page).locator(`button[data-part="date"][data-date="${d}"]`)
const title = (page: Page) => calendar(page).locator('[data-part="title"]')
const stops = (page: Page) => calendar(page).locator('button[data-part="date"][tabindex="0"]')
const gridHeights = (page: Page) => page.evaluate(() => [...document.querySelectorAll('.i-calendar table')].map((t) => Math.round(t.getBoundingClientRect().height)))

// The example folder cannot see the gate's own packages, so axe is loaded from the gate package.
async function axeViolations(page: Page) {
  const require = createRequire(path.resolve(import.meta.dirname, '../../../../../packages/gate/package.json'))
  const AxeBuilder = require('@axe-core/playwright').default as new (options: { page: Page }) => { analyze: () => Promise<{ violations: Array<{ id: string; impact?: string | null }> }> }
  // Colour contrast is only meaningful once every transition has settled.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'))
  const { violations } = await new AxeBuilder({ page }).analyze()
  return violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)
}

export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    // One tab stop (today), then the arrows, Home and End move the focus, and Space selects.
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(stops(page)).toHaveCount(1)
    await expect(stops(page)).toHaveAttribute('data-date', '2026-12-18')
    await expect(calendar(page).locator('[aria-current="date"]')).toHaveCount(1)
    await date(page, '2026-12-18').focus()
    await page.keyboard.press('ArrowRight')
    await expect(date(page, '2026-12-19')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(date(page, '2026-12-26')).toBeFocused()
    await page.keyboard.press('Home')
    await expect(date(page, '2026-12-21')).toBeFocused()
    await page.keyboard.press('End')
    await expect(date(page, '2026-12-27')).toBeFocused()
    await expect(stops(page)).toHaveCount(1)
    await page.keyboard.press('Space')
    await expect(date(page, '2026-12-27')).toHaveAttribute('aria-pressed', 'true')
    await expect(calendar(page).locator('[aria-pressed="true"]')).toHaveCount(1)
    expect(await axeViolations(page)).toEqual([])
  },
  async (page) => {
    // Six rows always: a month of four weeks has the same height as a month of six.
    const [december, february] = await gridHeights(page)
    expect(february).toBe(december)
    await expect(calendar(page).locator('tbody tr')).toHaveCount(6)
    // A day with five events shows three titles and "+2 more"; a muted day still shows its event.
    const busy = calendar(page).locator('td[data-date="2026-12-24"]')
    await expect(busy.locator('[data-part="event"]:visible')).toHaveCount(3)
    const more = busy.locator('[data-part="more"]')
    await expect(more).toHaveText('+2 more')
    // From the keyboard it shows the whole day; closed again, the grid has its height back.
    await more.focus()
    await page.keyboard.press('Enter')
    await expect(busy.locator('[data-part="event"]:visible')).toHaveCount(5)
    await page.keyboard.press('Space')
    await expect(busy.locator('[data-part="event"]:visible')).toHaveCount(3)
    expect((await gridHeights(page))[0]).toBe(december)
    await expect(calendar(page).locator('td[data-date="2026-11-30"] [data-part="event"]')).toHaveCount(1)
    // The multi-day event is on each day it covers.
    for (const d of ['2026-12-28', '2026-12-29', '2026-12-30']) await expect(calendar(page).locator(`td[data-date="${d}"] [data-part="event-title"]`, { hasText: 'Parish retreat' })).toHaveCount(1)
  },
  async (page) => {
    // Leaving the month by keyboard changes the month and keeps the focus on the date; the grid keeps its height.
    await page.setViewportSize({ width: 1280, height: 800 })
    const before = (await gridHeights(page))[0]
    await date(page, '2026-12-27').focus()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await expect(title(page)).toHaveText('January 2027')
    await expect(date(page, '2027-01-10')).toBeFocused()
    expect((await gridHeights(page))[0]).toBe(before)
    await page.keyboard.press('PageUp')
    await expect(title(page)).toHaveText('December 2026')
    await expect(date(page, '2026-12-10')).toBeFocused()
    // The buttons move the month too, and Today comes back.
    await calendar(page).getByRole('button', { name: 'Next month' }).click()
    await expect(title(page)).toHaveText('January 2027')
    await calendar(page).getByRole('button', { name: 'Today' }).click()
    await expect(title(page)).toHaveText('December 2026')
  },
  async (page) => {
    // At 320px the grid fits the screen, cells are 48px high and the list of days sits below.
    await page.setViewportSize({ width: 320, height: 700 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    const cell = await calendar(page).locator('td[data-date="2026-12-24"]').boundingBox()
    expect(Math.round(cell!.height)).toBe(49)
    await expect(calendar(page).locator('[data-part="agenda"]')).toBeVisible()
    await expect(calendar(page).locator('td[data-date="2026-12-24"] [data-part="events"]')).toBeHidden()
    const box = await calendar(page).locator('[data-part="agenda"]').boundingBox()
    expect((box?.x ?? 0) + (box?.width ?? 999)).toBeLessThanOrEqual(320)
  },
]
