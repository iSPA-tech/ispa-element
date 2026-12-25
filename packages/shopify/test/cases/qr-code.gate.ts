import { expect, type Page } from '@playwright/test'

export const gateActions = {
  basic: [async (page: Page) => expect(page.getByRole('img', { name: 'Open this page on your phone' })).toBeVisible()],
  download: [
    async (page: Page) => {
      const file = page.waitForEvent('download')
      await page.getByRole('button', { name: 'Download' }).click()
      expect((await file).suggestedFilename()).toBe('qr-code.svg')
    },
  ],
}
