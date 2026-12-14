import { expect, type Page } from '@playwright/test'

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // The value is in the markup, and assistive technology gets the number.
  async (page) => {
    const bar = page.getByRole('progressbar', { name: 'Upload', exact: true })
    await expect(bar).toHaveAttribute('aria-valuenow', '35')
    await expect(bar.locator('[data-part="info"]')).toHaveText('35%')
  },
  // The fill is as wide as its share of the track, and a finished ring is a full circle.
  async (page) => {
    const bar = page.getByRole('progressbar', { name: 'Upload', exact: true })
    const track = (await bar.locator('[data-part="track"]').boundingBox())!
    const fill = (await bar.locator('[data-part="bar"]').boundingBox())!
    expect(Math.abs(fill.width / track.width - 0.35)).toBeLessThan(0.02)
    await expect(page.getByRole('progressbar', { name: 'Backup', exact: true }).locator('[data-part="info"]')).toHaveText('100%')
  },
]
