import { expect, type Page } from '@playwright/test'

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // The value moves, and assistive technology gets the number.
  async (page) => {
    const bar = page.getByRole('progressbar', { name: 'Upload', exact: true })
    await expect(bar).toHaveAttribute('aria-valuenow', '35')
    await page.getByTestId('more').click()
    await expect(bar).toHaveAttribute('aria-valuenow', '70')
    await expect(bar.locator('[data-part="info"]')).toHaveText('70%')
  },
  // At 100 the bar is complete and stays inside its track.
  async (page) => {
    await page.getByTestId('more').click()
    const bar = page.getByRole('progressbar', { name: 'Upload', exact: true })
    await expect(bar).toHaveAttribute('aria-valuenow', '100')
    await expect
      .poll(async () => {
        const track = (await bar.locator('[data-part="track"]').boundingBox())!
        const fill = (await bar.locator('[data-part="bar"]').boundingBox())!
        return Math.abs(track.width - fill.width)
      })
      .toBeLessThan(1)
  },
]
