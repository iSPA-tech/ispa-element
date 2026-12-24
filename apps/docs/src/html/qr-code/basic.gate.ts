import { expect, type Page } from '@playwright/test'

// Both codes are drawn as one path in a square of the size asked for. Download saves qr-code.svg.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    const docs = page.getByRole('img', { name: 'Link to the docs' })
    await expect(docs).toBeVisible()
    await expect(docs.locator('path')).toHaveAttribute('d', /^M\d+ \d+h\d+v1H\d+z/)
    await expect(docs).not.toHaveAttribute('viewBox', '0 0 1 1')
    expect((await docs.boundingBox())?.width).toBe(160)
    const greeting = page.getByRole('img', { name: 'Greeting' })
    await expect(greeting.locator('path')).toHaveAttribute('d', /^M\d+ \d+h\d+v1H\d+z/)
    expect((await greeting.boundingBox())?.width).toBe(200)
    const icon = page.locator('.ispa-qr-code__icon')
    expect((await icon.boundingBox())!.width).toBeLessThanOrEqual(200 * 0.2 + 0.5)
  },
  async (page) => {
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Download' }).click()
    expect((await download).suggestedFilename()).toBe('qr-code.svg')
  },
]
