import { expect, type Page } from '@playwright/test'

export const gateActions = {
  basic: [
    async (page: Page) => {
      await page.getByRole('tab', { name: 'Returns' }).click()
      await expect(page.getByRole('tabpanel', { name: 'Returns' })).toBeVisible()
      await page.keyboard.press('ArrowLeft')
      await page.keyboard.press('Enter')
      await expect(page.getByRole('tabpanel')).toHaveText('Write here how long an order takes.')
    },
  ],
}
