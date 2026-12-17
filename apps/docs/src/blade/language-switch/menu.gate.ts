import { expect, type Page } from '@playwright/test'

// The button name is the label and the current language, and does not change when the panel opens.
const button = (page: Page) => page.getByRole('button', { name: 'VI, Language: Tiếng Việt' })
const item = (page: Page, name: string) => page.getByRole('menuitem', { name })

export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await expect(button(page)).toHaveText('VI')
    await expect(page.getByRole('menuitem')).toHaveCount(0)
    await button(page).click()
    await expect(page.getByRole('menuitem')).toHaveText(['Tiếng Việt', 'English', 'Français'])
    await expect(item(page, 'English')).toHaveAttribute('hreflang', 'en')
    await expect(item(page, 'Tiếng Việt')).toHaveAttribute('aria-current', 'true')
  },
  async (page) => {
    // Keyboard: ArrowDown opens the panel on the first item, the arrows wrap, Escape returns the focus to the button.
    await button(page).focus()
    await page.keyboard.press('ArrowDown')
    await expect(item(page, 'Tiếng Việt')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(item(page, 'English')).toBeFocused()
    await page.keyboard.press('End')
    await expect(item(page, 'Français')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(item(page, 'Tiếng Việt')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menuitem')).toHaveCount(0)
    await expect(button(page)).toBeFocused()
  },
]
