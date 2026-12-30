import { expect, type Page } from '@playwright/test'

const toast = (page: Page, text: string) => page.locator('[data-part="toast"]').filter({ hasText: text })

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // Over an open modal dialog the message can be read and used, and Escape on it leaves the dialog open.
  async (page) => {
    await page.getByRole('button', { name: 'Open a dialog' }).click()
    const dialog = page.getByRole('dialog', { name: 'Edit the post' })
    await dialog.getByRole('button', { name: 'Save' }).click()
    const failed = toast(page, 'Could not save the post')
    await expect(failed).toBeVisible()
    await failed.getByRole('button', { name: 'Dismiss' }).focus()
    await page.keyboard.press('Escape')
    await expect(failed).toHaveCount(0)
    await expect(dialog).toBeVisible()
    // A press on the message is not a press on the dark area.
    await dialog.getByRole('button', { name: 'Save' }).click()
    await failed.getByRole('button', { name: 'Dismiss' }).click()
    await expect(failed).toHaveCount(0)
    await expect(dialog).toBeVisible()
    // The message goes on in the page when the dialog closes.
    await dialog.getByRole('button', { name: 'Save' }).click()
    await expect(failed).toBeVisible()
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await expect(dialog).toBeHidden()
    await expect(failed).toBeVisible()
    await failed.getByRole('button', { name: 'Dismiss' }).click()
    await expect(failed).toHaveCount(0)
  },
]
