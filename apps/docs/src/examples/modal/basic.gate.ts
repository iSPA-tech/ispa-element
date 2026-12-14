import { expect, type Page } from '@playwright/test'

const dialog = (page: Page, name: string) => page.getByRole('dialog', { name })

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // Opens with the focus inside; Escape cancels and the focus returns to the button that opened it.
  async (page) => {
    const opener = page.getByRole('button', { name: 'Rename tag' })
    await opener.click()
    await expect(dialog(page, 'Rename the tag')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog(page, 'Rename the tag')).toBeHidden()
    await expect(opener).toBeFocused()
    await expect(page.getByTestId('log')).toHaveText('Last event: Rename cancelled')
  },
  // OK shows a spinner while the save runs, then the dialog closes.
  async (page) => {
    await page.getByRole('button', { name: 'Rename tag' }).click()
    const modal = dialog(page, 'Rename the tag')
    await modal.getByRole('textbox', { name: 'Name' }).fill('Youth')
    const save = modal.getByRole('button', { name: 'Save' })
    await save.click()
    await expect(save).toHaveAttribute('aria-busy', 'true')
    await expect(modal).toBeHidden()
    await expect(page.getByTestId('saved')).toHaveText('Last result: Saved Youth')
  },
  // The dark area and the close button cancel.
  async (page) => {
    await page.getByRole('button', { name: 'Rename tag' }).click()
    await page.mouse.click(5, 5)
    await expect(dialog(page, 'Rename the tag')).toBeHidden()
    await page.getByRole('button', { name: 'Rename tag' }).click()
    await dialog(page, 'Rename the tag').getByRole('button', { name: 'Close' }).click()
    await expect(dialog(page, 'Rename the tag')).toBeHidden()
  },
  // A pinned dialog ignores Escape and the dark area; only OK closes it.
  async (page) => {
    await page.getByRole('button', { name: 'Pinned dialog' }).click()
    const pinned = dialog(page, 'Pinned dialog')
    await page.keyboard.press('Escape')
    await page.mouse.click(5, 5)
    await expect(pinned).toBeVisible()
    await pinned.getByRole('button', { name: 'Understood' }).click()
    await expect(pinned).toBeHidden()
  },
  // Centered, without a footer.
  async (page) => {
    await page.getByRole('button', { name: 'Centered notice' }).click()
    const notice = dialog(page, 'Maintenance tonight')
    await expect(notice).toBeVisible()
    await expect(notice.getByRole('button', { name: 'OK' })).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(notice).toBeHidden()
  },
  // Nested: Escape closes the top dialog only.
  async (page) => {
    await page.getByRole('button', { name: 'Open first' }).click()
    await page.getByRole('button', { name: 'Open second' }).click()
    await expect(dialog(page, 'Second dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog(page, 'Second dialog')).toBeHidden()
    await expect(dialog(page, 'First dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog(page, 'First dialog')).toBeHidden()
  },
]
