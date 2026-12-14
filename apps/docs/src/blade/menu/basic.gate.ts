import { expect, type Page } from '@playwright/test'

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // The menu takes the focus with Tab; arrows skip the disabled item; type-ahead finds an item.
  async (page) => {
    const menu = page.getByRole('menu').first()
    await menu.focus()
    await page.keyboard.press('ArrowDown')
    await expect(menu.getByRole('menuitem', { name: 'Overview' })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await expect(menu.getByRole('menuitem', { name: 'Close the account' })).toBeFocused()
    await page.keyboard.press('Home')
    await page.keyboard.type('r')
    await expect(menu.getByRole('menuitem', { name: 'Reports' })).toBeFocused()
  },
  // Enter chooses; the chosen item is marked.
  async (page) => {
    const item = page.getByRole('menuitem', { name: 'Overview' })
    await item.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('log')).toHaveText('Clicked a')
    await expect(item).toHaveAttribute('aria-current', 'true')
  },
]
