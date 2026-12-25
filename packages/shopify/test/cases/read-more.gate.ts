import { expect, type Page } from '@playwright/test'

const height = (page: Page) => page.locator('.ispa-read-more__body').evaluate((el) => el.clientHeight)
export const gateActions = {
  basic: [
    async (page: Page) => {
      const before = await height(page)
      await page.getByRole('button', { name: 'Read more' }).click()
      await expect(page.getByRole('button', { name: 'Show less' })).toBeVisible()
      expect(await height(page)).toBeGreaterThan(before * 2)
    },
  ],
  // The whole text shows, so there is nothing to open.
  short: [async (page: Page) => expect(page.getByRole('button')).toHaveCount(0)],
}
