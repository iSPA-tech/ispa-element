import { expect, type Page } from '@playwright/test'

const pill = (page: Page, id: string) => page.getByTestId(id)

// The title carries the full text only while the text is cut. A short pill has none; the cut one has it.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(pill(page, 'primary')).not.toHaveAttribute('title', /.+/)
    await expect(pill(page, 'long')).toHaveAttribute('title', 'Element 2026.12 adds a code block, a theme switch and many more components')
    const box = await pill(page, 'long').boundingBox()
    expect(box!.width).toBeLessThanOrEqual(256)
  },
  async (page) => {
    // The link is reached with the keyboard and goes where it says.
    await pill(page, 'primary').focus()
    await expect(pill(page, 'primary')).toBeFocused()
    await expect(pill(page, 'primary')).toHaveAttribute('href', '#release')
    await pill(page, 'neutral').hover()
    await expect(pill(page, 'neutral').locator('[data-part="arrow"]')).toBeVisible()
  },
]
