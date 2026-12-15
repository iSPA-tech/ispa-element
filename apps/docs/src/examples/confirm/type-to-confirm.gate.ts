import { expect, type Page } from '@playwright/test'

const dialog = (page: Page) => page.getByRole('alertdialog')
const ok = (page: Page) => dialog(page).getByRole('button', { name: 'Delete site' })

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // The focus starts in the labelled field and OK is disabled; a wrong text and Enter change nothing.
  async (page) => {
    const opener = page.getByRole('button', { name: 'Delete the site' })
    await opener.click()
    await expect(dialog(page)).toBeVisible()
    const field = dialog(page).getByLabel('Type my-site to confirm')
    await expect(field).toBeFocused()
    await expect(field).toHaveAttribute('autocomplete', 'off')
    await expect(ok(page)).toBeDisabled()
    await page.keyboard.type('my-sit')
    await page.keyboard.press('Enter')
    await expect(dialog(page)).toBeVisible()
    await expect(ok(page)).toBeDisabled()
    // Case counts.
    await field.fill('My-Site')
    await expect(ok(page)).toBeDisabled()
    // Escape cancels and the focus returns to the opener.
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toBeHidden()
    await expect(page.getByTestId('log')).toHaveText('Last answer: Kept')
    await expect(opener).toBeFocused()
  },
  // The exact text, with spaces around it, enables OK; Enter then confirms. A new dialog starts empty.
  async (page) => {
    await page.getByRole('button', { name: 'Delete the site' }).click()
    const field = dialog(page).getByLabel('Type my-site to confirm')
    await expect(field).toHaveValue('')
    await page.keyboard.type(' my-site ')
    await expect(ok(page)).toBeEnabled()
    await page.keyboard.press('Enter')
    await expect(dialog(page)).toBeHidden()
    await expect(page.getByTestId('log')).toHaveText('Last answer: Deleted')
  },
  // OK by click works too once the text matches.
  async (page) => {
    await page.getByRole('button', { name: 'Delete the site' }).click()
    await page.keyboard.type('my-site')
    await ok(page).click()
    await expect(dialog(page)).toBeHidden()
    await expect(page.getByTestId('log')).toHaveText('Last answer: Deleted')
  },
]
