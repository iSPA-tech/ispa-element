import { expect, type Page } from '@playwright/test'

const meter = (page: Page, id: string) => page.getByTestId(id)

// Normal shows no warning; 80% and 100% add words and an icon next to the colour; the bar never runs past the track;
// every meter is announced as a meter with its used text.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await expect(meter(page, 'normal').locator('.ispa-usage-meter__status')).toHaveCount(0)
    await expect(meter(page, 'normal').getByRole('meter', { name: 'Storage' })).toHaveAttribute('aria-valuetext', '33 GB of 50 GB used')
    await expect(meter(page, 'normal').locator('.ispa-usage-meter__legend-label')).toHaveText(['Photos', 'Documents', 'Backups'])
  },
  async (page) => {
    await expect(meter(page, 'warning').locator('.ispa-usage-meter__status')).toHaveText('Almost at the limit')
    await expect(meter(page, 'warning').locator('.ispa-usage-meter__status svg')).toBeVisible()
    await expect(meter(page, 'danger').locator('.ispa-usage-meter__status')).toHaveText('Limit reached')
    await expect(meter(page, 'danger').getByRole('meter')).toHaveAttribute('aria-valuenow', '50')
  },
  async (page) => {
    const track = meter(page, 'danger').locator('.ispa-usage-meter__track')
    const trackWidth = (await track.boundingBox())!.width
    const used = await meter(page, 'danger')
      .locator('.ispa-usage-meter__segment')
      .evaluateAll((segments) => segments.reduce((sum, el) => sum + el.getBoundingClientRect().width, 0))
    expect(used).toBeLessThanOrEqual(trackWidth + 1)
    await expect(meter(page, 'emails').locator('.ispa-usage-meter__used')).toHaveText('12,480 of 20,000 used')
  },
]
