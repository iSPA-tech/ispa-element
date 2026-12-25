import { expect, type Page } from '@playwright/test'

// A value too long for a QR code shows the error square, with no image and no Download button.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await expect(page.locator('.ispa-qr-code__error')).toHaveText('This text is too long for a QR code')
    await expect(page.locator('.ispa-qr-code__error')).toBeVisible()
    await expect(page.getByRole('img', { name: 'Too long' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Download' })).toBeHidden()
  },
]
