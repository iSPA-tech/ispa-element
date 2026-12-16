import { expect, type Page } from '@playwright/test'

const html = (page: Page) => page.locator('html')

// The switch writes `data-theme` on <html> and a choice in localStorage. Every action puts both back as it found them
// (and the switches back on System), so no example that runs after this one sees a theme it did not ask for.
async function restore(page: Page, theme: string | null) {
  // Back on System first, so the switches on the page start the next action from where they began.
  await page.getByTestId('segmented').getByRole('radio', { name: 'System' }).click()
  await page.evaluate((original) => {
    localStorage.removeItem('ispa.theme')
    if (original === null) document.documentElement.removeAttribute('data-theme')
    else document.documentElement.setAttribute('data-theme', original)
  }, theme)
}

// A view transition (expressive motion) runs for 400ms; wait until it is over before looking at the page.
const settled = (page: Page) => page.waitForFunction(() => !document.getAnimations().some((a) => (a.effect as { pseudoElement?: string } | null)?.pseudoElement?.startsWith('::view-transition')))

export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    const original = await html(page).getAttribute('data-theme')
    const group = page.getByTestId('segmented')
    await expect(group).toHaveAttribute('role', 'radiogroup')
    await expect(group.getByRole('radio', { name: 'System' })).toHaveAttribute('aria-checked', 'true')
    // Pick dark.
    await group.getByRole('radio', { name: 'Dark' }).click()
    await expect(html(page)).toHaveAttribute('data-theme', 'dark')
    await expect(group.getByRole('radio', { name: 'Dark' })).toHaveAttribute('aria-checked', 'true')
    expect(await page.evaluate(() => localStorage.getItem('ispa.theme'))).toBe('dark')
    await expect(page.getByTestId('last')).toHaveText('Last choice: dark')
    await settled(page)
    await restore(page, original)
  },
  async (page) => {
    const original = await html(page).getAttribute('data-theme')
    const group = page.getByTestId('segmented')
    // The arrow keys choose as they move.
    await group.getByRole('radio', { name: 'System' }).focus()
    await page.keyboard.press('Home')
    await expect(html(page)).toHaveAttribute('data-theme', 'light')
    await expect(group.getByRole('radio', { name: 'Light' })).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(html(page)).toHaveAttribute('data-theme', 'dark')
    await settled(page)
    await restore(page, original)
  },
  async (page) => {
    const original = await html(page).getAttribute('data-theme')
    const toggle = page.getByTestId('toggle')
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await expect(html(page)).toHaveAttribute('data-theme', 'dark')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await expect(html(page)).toHaveAttribute('data-theme', 'light')
    await settled(page)
    await restore(page, original)
  },
]
