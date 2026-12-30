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
  // The answer decides: Delete removes a post, Keep it does not.
  async (page) => {
    await page.getByRole('button', { name: 'Delete a post' }).click()
    // Destructive: Enter on the open dialog keeps the post.
    await expect(dialog(page).getByRole('button', { name: 'Keep it' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('posts')).toHaveText('Posts: 3')
    await page.getByRole('button', { name: 'Delete a post' }).click()
    await dialog(page).getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(dialog(page)).toBeHidden()
    await expect(page.getByTestId('posts')).toHaveText('Posts: 2')
  },
  // x-ispa-confirm: the form is submitted only after OK.
  async (page) => {
    await page.getByRole('button', { name: 'Delete with a form' }).click()
    await expect(dialog(page)).toContainText('Delete this post for good?')
    await expect(dialog(page).getByRole('button', { name: 'Cancel' })).toBeFocused()
    await dialog(page).getByRole('button', { name: 'Cancel' }).click()
    await expect(page.getByTestId('log')).not.toHaveText('Last answer: Form deleted')
    await page.getByRole('button', { name: 'Delete with a form' }).click()
    await dialog(page).getByRole('button', { name: 'OK' }).click()
    await expect(page.getByTestId('log')).toHaveText('Last answer: Form deleted')
  },
]
