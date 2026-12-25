import { expect, type Page } from '@playwright/test'

// Open a thumbnail, move with the keys and the arrows, zoom, then Escape: focus returns to the thumbnail.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    const thumbs = page.locator('.ispa-lightbox__thumbnail')
    await expect(thumbs).toHaveCount(6)
    await thumbs.nth(1).click()
    const dialog = page.getByRole('dialog', { name: 'A quiet street' })
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('.ispa-lightbox__counter')).toHaveText('2 of 6')
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('dialog', { name: 'Market' })).toBeVisible()
    await expect(page.locator('.ispa-lightbox__counter')).toHaveText('3 of 6')
    await page.getByRole('button', { name: 'Previous image' }).click()
    await expect(page.locator('.ispa-lightbox__counter')).toHaveText('2 of 6')
    const zoom = page.getByRole('button', { name: 'Zoom' })
    await zoom.click()
    await expect(zoom).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(thumbs.nth(1)).toBeFocused()
  },
]
