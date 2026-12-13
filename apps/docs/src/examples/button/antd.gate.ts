import { expect, type Page } from '@playwright/test'

const HEIGHTS = { xs: 26, sm: 28, base: 32, md: 36, lg: 40 }

/** Footprint: every size of the control scale, in pixels. */
export const gateActions = [
  async (page: Page) => {
    for (const [size, height] of Object.entries(HEIGHTS)) expect((await page.locator(`[data-size-example="${size}"]`).boundingBox())?.height, size).toBe(height)
    // A dashed edge adds nothing to the height.
    expect((await page.getByRole('button', { name: 'Dashed' }).boundingBox())?.height).toBe(32)
  },
]
