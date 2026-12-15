import { expect, type Page } from '@playwright/test'

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // The value is in the markup, and assistive technology gets the number.
  async (page) => {
    const bar = page.getByRole('progressbar', { name: 'Upload', exact: true })
    await expect(bar).toHaveAttribute('aria-valuenow', '35')
    await expect(bar.locator('[data-part="info"]')).toHaveText('35%')
  },
  // The fill slides in from the start of the track by its share (it moves with `translate`, never `width`), and a
  // finished ring is a full circle.
  async (page) => {
    const bar = page.getByRole('progressbar', { name: 'Upload', exact: true })
    // This page injects its stylesheet from a script, so the fill may still be sliding to its place when it arrives.
    await expect
      .poll(async () => {
        const track = (await bar.locator('[data-part="track"]').boundingBox())!
        const fill = (await bar.locator('[data-part="bar"]').boundingBox())!
        return Math.abs((fill.x + fill.width - track.x) / track.width - 0.35)
      })
      .toBeLessThan(0.02)
    await expect(page.getByRole('progressbar', { name: 'Backup', exact: true }).locator('[data-part="info"]')).toHaveText('100%')
  },
  // Right to left, the fill comes in from the right edge of the track.
  async (page) => {
    await page.evaluate(() => (document.documentElement.dir = 'rtl'))
    const bar = page.getByRole('progressbar', { name: 'Upload', exact: true })
    // Switching the direction slides the fill across, so wait for it to settle.
    await expect
      .poll(async () => {
        const track = (await bar.locator('[data-part="track"]').boundingBox())!
        const fill = (await bar.locator('[data-part="bar"]').boundingBox())!
        return Math.abs((track.x + track.width - fill.x) / track.width - 0.35)
      })
      .toBeLessThan(0.02)
    await page.evaluate(() => (document.documentElement.dir = 'ltr'))
  },
]
