import { expect, type Page } from '@playwright/test'

// The clipboard needs a permission in a headless browser; localhost is a secure context.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    // The name changes while copied, so the button is found by position, not by name.
    const button = page.locator('ispa-copy-button').first().getByRole('button')
    await button.click()
    await expect(button).toHaveText('Copied')
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('sk_live_51Hx9aQ2eZvKG')
    await expect(page.getByRole('status').first()).toHaveText('Copied')
    // It goes back by itself.
    await expect(button).toHaveText('Copy key', { timeout: 4000 })
  },
  async (page) => {
    await page.getByRole('button', { name: 'Copy command' }).click()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('npm i @ispa-tech/element-vue')
  },
]
