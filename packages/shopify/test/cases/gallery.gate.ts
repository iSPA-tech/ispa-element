import { expect, type Page } from '@playwright/test'

export const gateActions = {
  square: [
    async (page: Page) => {
      await page.locator('.ispa-lightbox__thumbnail').first().click()
      await expect(page.getByRole('dialog', { name: 'A shirt' })).toBeVisible()
      await page.keyboard.press('ArrowRight')
      await expect(page.getByRole('dialog', { name: 'The sleeve' })).toContainText('2 of 3')
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toHaveCount(0)
    },
  ],
}
