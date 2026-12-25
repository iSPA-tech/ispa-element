import { expect, type Page } from '@playwright/test'

export const gateActions = {
  basic: [
    async (page: Page) => {
      const message = page.getByText('Orders placed before noon')
      await page.getByRole('button', { name: 'Dismiss' }).click()
      await expect(message).toHaveCount(0)
      await page.reload()
      await expect(message).toBeHidden()
      // Another text has not been closed.
      await page.evaluate(() => localStorage.setItem(document.querySelector('.ispa-store')!.id, 'the text of last week'))
      await page.reload()
      await expect(message).toBeVisible()
    },
  ],
}
