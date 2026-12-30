import { expect, type Page } from '@playwright/test'

const dialog = (page: Page) => page.getByRole('alertdialog')
/** What gives the focus back may do so a few frames later. */
const settle = (page: Page) => page.waitForTimeout(200)

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // Cancel: the row is still there, and its button has the focus again.
  async (page) => {
    const opener = page.getByRole('button', { name: 'Delete Emma' })
    await opener.click()
    await expect(dialog(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toBeHidden()
    await settle(page)
    await expect(opener).toBeFocused()
  },
  // OK: the row and its button are gone, and the focus is on the heading and stays there.
  async (page) => {
    await page.getByRole('button', { name: 'Delete Emma' }).click()
    await dialog(page).getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(dialog(page)).toBeHidden()
    const heading = page.getByRole('heading', { name: 'Books: 2' })
    await expect(heading).toBeFocused()
    await settle(page)
    await expect(heading).toBeFocused()
  },
]
