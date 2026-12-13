import { expect, type Page } from '@playwright/test'

const dialog = (page: Page) => page.getByRole('alertdialog')

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // Opens as a modal with the focus on OK; Escape cancels and the focus returns to the opener.
  async (page) => {
    const opener = page.getByRole('button', { name: 'Leave the page' })
    await opener.click()
    await expect(dialog(page)).toBeVisible()
    await expect(dialog(page)).toHaveAccessibleName('Leave this page?')
    await expect(dialog(page).getByRole('button', { name: 'OK' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toBeHidden()
    await expect(page.getByTestId('log')).toHaveText('Last answer: Stayed')
    await expect(opener).toBeFocused()
  },
  // Enter confirms; Tab stays inside the dialog.
  async (page) => {
    await page.getByRole('button', { name: 'Leave the page' }).click()
    await page.keyboard.press('Shift+Tab')
    await expect(dialog(page).getByRole('button', { name: 'Cancel' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(dialog(page).getByRole('button', { name: 'OK' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(dialog(page)).toBeHidden()
    await expect(page.getByTestId('log')).toHaveText('Last answer: Left')
  },
  // A promise keeps OK busy, then the dialog closes.
  async (page) => {
    await page.getByRole('button', { name: 'Delete a post' }).click()
    const ok = dialog(page).getByRole('button', { name: 'Delete' })
    await ok.click()
    await expect(ok).toHaveAttribute('aria-busy', 'true')
    await expect(dialog(page)).toBeHidden()
    await expect(page.getByTestId('posts')).toHaveText('Posts: 2')
  },
  // A rejected promise keeps the dialog open; Cancel then closes it.
  async (page) => {
    await page.getByRole('button', { name: 'Publish (fails)' }).click()
    await dialog(page).getByRole('button', { name: 'Publish', exact: true }).click()
    await expect(page.locator('[data-part="toast"]')).toContainText('Could not publish')
    await expect(dialog(page)).toBeVisible()
    await expect(dialog(page).getByRole('button', { name: 'Publish', exact: true })).toBeEnabled()
    await dialog(page).getByRole('button', { name: 'Cancel' }).click()
    await expect(dialog(page)).toBeHidden()
    await expect(page.getByTestId('log')).toHaveText('Last answer: Publish cancelled')
  },
]
