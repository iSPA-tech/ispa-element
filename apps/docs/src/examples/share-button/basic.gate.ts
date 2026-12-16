import { expect, type Page } from '@playwright/test'

const share = (page: Page) => page.locator('.i-share-button')
const trigger = (page: Page) => share(page).locator('summary')
const menu = (page: Page) => share(page).locator('[data-part="menu"]')

// The browser of the gate may or may not have the Web Share API, so each action sets it up: removed for the menu,
// replaced by a recorder for the share sheet. Nothing is left behind, the page is loaded again for each check.
const withoutShareApi = (page: Page) => page.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }))

export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    // No Web Share API: the menu with one link for each service and a copy-link item.
    await page.setViewportSize({ width: 1280, height: 800 })
    await withoutShareApi(page)
    await expect(menu(page)).toBeHidden()
    await trigger(page).click()
    await expect(menu(page)).toBeVisible()
    await expect(menu(page).getByRole('link')).toHaveText(['Facebook', 'X', 'LinkedIn', 'Email'])
    const facebook = menu(page).getByRole('link', { name: 'Facebook' })
    await expect(facebook).toHaveAttribute('href', 'https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fexample.com%2Fblog%2Ffirst-year')
    await expect(facebook).toHaveAttribute('target', '_blank')
    await expect(facebook).toHaveAttribute('rel', 'noopener noreferrer')
    await expect(menu(page).getByRole('button', { name: 'Copy link' })).toBeVisible()
  },
  async (page) => {
    // Keyboard: ArrowDown opens and moves, Escape closes and returns the focus to the button.
    await withoutShareApi(page)
    await trigger(page).focus()
    await page.keyboard.press('ArrowDown')
    await expect(menu(page).getByRole('link', { name: 'Facebook' })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(menu(page).getByRole('link', { name: 'X', exact: true })).toBeFocused()
    await page.keyboard.press('End')
    await expect(menu(page).getByRole('button', { name: 'Copy link' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(menu(page)).toBeHidden()
    await expect(trigger(page)).toBeFocused()
  },
  async (page) => {
    // The menu also closes on a press outside the component.
    await withoutShareApi(page)
    await trigger(page).click()
    await expect(menu(page)).toBeVisible()
    await page.getByRole('heading').click()
    await expect(menu(page)).toBeHidden()
  },
  async (page) => {
    // With the Web Share API the button opens the share sheet and the menu stays closed.
    await page.evaluate(() => {
      const w = window as unknown as { shared: unknown[] }
      w.shared = []
      Object.defineProperty(navigator, 'share', { value: async (data: unknown) => void w.shared.push(data), configurable: true })
    })
    await trigger(page).click()
    await expect.poll(() => page.evaluate(() => (window as unknown as { shared: unknown[] }).shared)).toEqual([
      { url: 'https://example.com/blog/first-year', title: 'Opening the studio: our first year' },
    ])
    await expect(menu(page)).toBeHidden()
  },
  async (page) => {
    // A share sheet the visitor closes is not an error and does not open the menu.
    await page.evaluate(() => Object.defineProperty(navigator, 'share', { value: () => Promise.reject(new DOMException('closed', 'AbortError')), configurable: true }))
    await trigger(page).click()
    await page.waitForTimeout(100)
    await expect(menu(page)).toBeHidden()
    // At 320px the menu fits inside the screen.
    await withoutShareApi(page)
    await page.setViewportSize({ width: 320, height: 700 })
    await trigger(page).click()
    const box = await menu(page).boundingBox()
    expect((box?.x ?? 0) + (box?.width ?? 999)).toBeLessThanOrEqual(320)
  },
]
