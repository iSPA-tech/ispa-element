import { expect, type Page } from '@playwright/test'

export const gateActions = {
  basic: [
    async (page: Page) => {
      // The clipboard of the browser asks for a permission that a test page has not.
      await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text: string) => void Object.assign(window, { copied: text }) } }))
      await page.getByRole('button', { name: 'Copy the code' }).click()
      await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
      expect(await page.evaluate(() => (window as { copied?: string }).copied)).toBe('WELCOME10')
    },
  ],
}
