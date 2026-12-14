import { expect, type Page } from '@playwright/test'

const menu = (page: Page) => page.getByRole('menu')

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // A mouse click opens the menu and keeps the focus on the button; Escape closes it and returns the focus.
  async (page) => {
    const trigger = page.getByRole('button', { name: 'Actions' })
    await trigger.click()
    await expect(menu(page)).toBeVisible()
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await expect(trigger).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(menu(page).getByRole('menuitem', { name: 'Edit' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(menu(page)).toHaveCount(0)
    await expect(trigger).toBeFocused()
  },
  // The keyboard skips the disabled item; Enter chooses and closes.
  async (page) => {
    const trigger = page.getByRole('button', { name: 'Actions' })
    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(menu(page).getByRole('menuitem', { name: 'Edit' })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(menu(page).getByRole('menuitem', { name: 'Delete' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(menu(page)).toHaveCount(0)
    await expect(page.getByTestId('log')).toHaveText('Last choice: Chose remove')
  },
  // A click outside closes it.
  async (page) => {
    await page.getByRole('button', { name: 'Actions' }).click()
    await page.getByRole('heading', { name: 'Menu opened by a click' }).click()
    await expect(menu(page)).toHaveCount(0)
  },
  // The controlled dropdown reports its state.
  async (page) => {
    await page.getByRole('button', { name: 'Controlled' }).click()
    await expect(page.getByTestId('state')).toHaveText('open')
    await page.getByRole('menuitem', { name: 'Alpha' }).click()
    await expect(page.getByTestId('state')).toHaveText('closed')
  },
  // Inside a modal dialog the menu is visible and clickable; Escape closes the menu first and the dialog second.
  async (page) => {
    await page.getByRole('button', { name: 'Open the dialog' }).click()
    const dialog = page.getByRole('dialog', { name: 'Post options' })
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Dialog actions' }).click()
    await expect(menu(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(menu(page)).toHaveCount(0)
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Dialog actions' }).click()
    await menu(page).getByRole('menuitem', { name: 'Archive' }).click()
    await expect(page.getByTestId('log')).toHaveText('Last choice: Dialog chose archive')
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  },
]
