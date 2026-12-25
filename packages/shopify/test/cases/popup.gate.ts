import { expect, type Page } from '@playwright/test'

const openAndClose = (button: string, name: string) => async (page: Page) => {
  const dialog = page.getByRole('dialog', { name })
  await page.getByRole('button', { name: button }).click()
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('button', { name: button })).toBeFocused()
  // The dark area beside the panel.
  await page.keyboard.press('Enter')
  await expect(dialog).toBeVisible()
  await page.mouse.click(4, 4)
  await expect(dialog).toBeHidden()
}
export const gateActions = { basic: [openAndClose('Delivery and returns', 'Delivery and returns')], side: [openAndClose('Size guide', 'Sizes')] }
