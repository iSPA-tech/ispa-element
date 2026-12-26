import { expect, type Page } from '@playwright/test'

const slider = (page: Page) => page.getByRole('slider', { name: 'Comparison position' })
const pos = (page: Page) => page.locator('.i-compare-slider').evaluate((el) => (el as HTMLElement).style.getPropertyValue('--pos'))

// Starts at 50; the keys move it by 1, 10, to the edges; a drag from anywhere in the box moves the divider; the
// before picture is clipped at the divider and the chips name the two sides.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await expect(slider(page)).toHaveAttribute('aria-valuetext', '50% Before')
    await expect.poll(() => pos(page)).toBe('50%')
    await expect(page.locator('.i-compare-slider [data-part="chip"]')).toHaveText(['Before', 'After'])
    await slider(page).focus()
    await page.keyboard.press('ArrowRight')
    await expect(slider(page)).toHaveAttribute('aria-valuetext', '51% Before')
    await page.keyboard.press('PageDown')
    await expect(slider(page)).toHaveAttribute('aria-valuetext', '41% Before')
    await page.keyboard.press('Home')
    await expect(slider(page)).toHaveAttribute('aria-valuetext', '0% Before')
    await expect.poll(() => pos(page)).toBe('0%')
    await page.keyboard.press('End')
    await expect(slider(page)).toHaveAttribute('aria-valuetext', '100% Before')
    await expect(page.getByTestId('position')).toHaveText('Divider at 100%')
    await expect(page.locator('.i-compare-slider [data-part="handle"]')).toBeVisible()
  },
  async (page) => {
    const box = (await page.locator('.i-compare-slider').boundingBox())!
    await page.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.2)
    await page.mouse.down()
    await expect.poll(async () => Number((await pos(page)).replace('%', ''))).toBeGreaterThan(20)
    await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.8)
    await page.mouse.up()
    await expect.poll(async () => Number((await pos(page)).replace('%', ''))).toBeGreaterThan(70)
    await expect(page.getByTestId('position')).toHaveText(/Divider at (7\d|8\d)%/)
  },
]
