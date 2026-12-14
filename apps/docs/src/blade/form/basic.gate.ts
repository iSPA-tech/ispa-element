import { expect, type Page } from '@playwright/test'

/** Scripted action for the gate: the form is server-validated, so the page only checks the submit hook and the labels. */
export const gateActions = [
  async (page: Page) => {
    await page.getByTestId('name').fill('Giáo xứ Phú Cam')
    await page.getByTestId('save').click()
    await expect(page.getByTestId('result')).toHaveText('Saved')
    await expect(page.getByLabel('Parish name')).toHaveValue('Giáo xứ Phú Cam')
  },
]
