import { createRequire } from 'node:module'
import path from 'node:path'
import { expect, type Page } from '@playwright/test'

// Two examples share the default name: the first is the Christmas Mass, the last the retreat.
const trigger = (page: Page, name: string) => page.getByRole('button', { name }).first()
const menu = (page: Page) => page.getByRole('menu')
const links = (page: Page) => menu(page).getByRole('menuitem')

// The example folder cannot see the gate's own packages, so axe is loaded from the gate package.
async function axeViolations(page: Page) {
  const require = createRequire(path.resolve(import.meta.dirname, '../../../../../packages/gate/package.json'))
  const AxeBuilder = require('@axe-core/playwright').default as new (options: { page: Page }) => { analyze: () => Promise<{ violations: Array<{ id: string; impact?: string | null }> }> }
  // The menu fades in; colour contrast is only meaningful once it has settled.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'))
  const { violations } = await new AxeBuilder({ page }).analyze()
  return violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)
}

export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    // A click opens the menu: Google and Outlook in a new tab, and the file as a download.
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(menu(page)).toHaveCount(0)
    await trigger(page, 'Add to calendar').click()
    await expect(links(page)).toHaveText(['Google Calendar', 'Outlook.com', 'Apple Calendar or other app (.ics)'])
    const google = links(page).nth(0)
    await expect(google).toHaveAttribute('href', /^https:\/\/calendar\.google\.com\/calendar\/render\?action=TEMPLATE&text=Christmas%20Mass&dates=20261224T163000Z\/20261224T173000Z&details=/)
    await expect(google).toHaveAttribute('target', '_blank')
    await expect(google).toHaveAttribute('rel', 'noopener')
    await expect(links(page).nth(1)).toHaveAttribute('href', /startdt=2026-12-24T16%3A30%3A00Z/)
    await expect(links(page).nth(2)).toHaveAttribute('download', 'christmas-mass.ics')
    await expect(links(page).nth(2)).toHaveAttribute('href', /^data:text\/calendar;charset=utf-8,BEGIN%3AVCALENDAR%0D%0A/)
    // Axe is clean with the menu open, in the light and in the dark theme.
    expect(await axeViolations(page)).toEqual([])
    const url = new URL(page.url())
    url.searchParams.set('theme', 'dark')
    await page.goto(url.toString())
    await trigger(page, 'Add to calendar').click()
    await expect(links(page)).toHaveCount(3)
    expect(await axeViolations(page)).toEqual([])
    await page.keyboard.press('Escape')
    await expect(menu(page)).toHaveCount(0)
  },
  async (page) => {
    // Keyboard: Enter opens the menu on the first link, the arrows move, Escape closes and returns to the button.
    await trigger(page, 'Add to calendar').focus()
    await page.keyboard.press('Enter')
    await expect(links(page).nth(0)).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(links(page).nth(1)).toBeFocused()
    await page.keyboard.press('End')
    await expect(links(page).nth(2)).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(menu(page)).toHaveCount(0)
    await expect(trigger(page, 'Add to calendar')).toBeFocused()
  },
  async (page) => {
    // A repeating event has no Outlook item and carries the rule.
    await trigger(page, 'Add the Sunday Mass').click()
    await expect(links(page)).toHaveText(['Google Calendar', 'Apple Calendar or other app (.ics)'])
    await expect(links(page).nth(0)).toHaveAttribute('href', /recur=RRULE%3AFREQ%3DWEEKLY%3BUNTIL%3D20261227T165959Z/)
    await page.keyboard.press('Escape')
  },
  async (page) => {
    // At 375px the menu fits the screen and every link is at least 44px tall.
    await page.setViewportSize({ width: 375, height: 700 })
    await page.getByRole('button', { name: 'Add to calendar' }).last().click()
    await expect(links(page)).toHaveCount(3)
    // The expressive menu grows in; it is measured once it has settled.
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'))
    const box = await menu(page).boundingBox()
    expect((box?.x ?? -1)).toBeGreaterThanOrEqual(0)
    expect((box?.x ?? 0) + (box?.width ?? 999)).toBeLessThanOrEqual(375)
    for (const height of await links(page).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))) expect(height).toBeGreaterThanOrEqual(44)
  },
]
