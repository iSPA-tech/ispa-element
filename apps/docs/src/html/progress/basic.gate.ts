import { expect, type Page } from '@playwright/test'

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // The value moves, and assistive technology gets the number.
  async (page) => {
    const bar = page.getByRole('progressbar', { name: 'Upload', exact: true })
    await expect(bar).toHaveAttribute('aria-valuenow', '35')
    await page.getByTestId('more').click()
    await expect(bar).toHaveAttribute('aria-valuenow', '70')
    await expect(bar.locator('.ispa-progress__info')).toHaveText('70%')
  },
  // At 100 the bar is complete and stays inside its track.
  async (page) => {
    await page.getByTestId('more').click()
    const bar = page.getByRole('progressbar', { name: 'Upload', exact: true })
    await expect(bar).toHaveAttribute('aria-valuenow', '100')
    await expect
      .poll(async () => {
        const track = (await bar.locator('.ispa-progress__track').boundingBox())!
        const fill = (await bar.locator('.ispa-progress__bar').boundingBox())!
        // The fill moves with `translate`: complete means it has slid back to the start of the track.
        return Math.abs(track.width - fill.width) + Math.abs(track.x - fill.x)
      })
      .toBeLessThan(1)
  },
  // Start again: at 0 the fill has slid out of the track, so nothing of it shows.
  async (page) => {
    await page.getByRole('button', { name: 'Start again' }).click()
    const bar = page.getByRole('progressbar', { name: 'Upload', exact: true })
    await expect(bar).toHaveAttribute('aria-valuenow', '0')
    await expect
      .poll(async () => {
        const track = (await bar.locator('.ispa-progress__track').boundingBox())!
        const fill = (await bar.locator('.ispa-progress__bar').boundingBox())!
        return fill.x + fill.width - track.x
      })
      .toBeLessThan(1)
  },
]
