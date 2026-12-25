import { expect, type Page } from '@playwright/test'

/** The middle of the drawn handle, which must be where the native range is dragged from. */
const handleAt = async (page: Page, id: string) => {
  const box = (await page.locator('ispa-slider', { has: page.getByTestId(id) }).locator('.ispa-slider__handle').boundingBox())!
  return box.x + box.width / 2
}

/** Scripted actions for the gate: the keyboard, a press and a drag with the mouse, and the disabled slider. */
export const gateActions = [
  async (page: Page) => {
    const scale = page.getByTestId('scale')
    await scale.focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByTestId('scale-value')).toHaveText('Answer: 4')
    await page.keyboard.press('End')
    await expect(page.getByTestId('scale-value')).toHaveText('Answer: 5')
    await page.keyboard.press('Home')
    await expect(page.getByTestId('scale-value')).toHaveText('Answer: 1')
    // The value bubble shows with the keyboard focus.
    await expect(page.locator('ispa-slider', { has: scale }).locator('.ispa-slider__tooltip')).toBeVisible()
  },
  async (page: Page) => {
    const box = (await page.locator('ispa-slider', { has: page.getByTestId('volume') }).boundingBox())!
    const y = box.y + box.height / 2
    await page.mouse.move(box.x + box.width * 0.5, y)
    await page.mouse.down()
    await expect(page.getByTestId('volume-value')).toHaveText('Volume: 50')
    await expect.poll(() => handleAt(page, 'volume')).toBeCloseTo(box.x + box.width * 0.5, 0)
    // Drags on even when the pointer leaves the rail.
    await page.mouse.move(box.x + box.width * 0.83, box.y + 200)
    await expect(page.getByTestId('volume-value')).toHaveText('Volume: 80')
    await expect.poll(() => handleAt(page, 'volume')).toBeCloseTo(box.x + box.width * 0.8, 0)
    await expect(page.getByTestId('volume-done')).toHaveText('Finished at:')
    await page.mouse.up()
    await expect(page.getByTestId('volume-done')).toHaveText('Finished at: 80')
    await expect(page.getByTestId('volume')).toBeFocused()
    // Dragged past the end: the maximum.
    await page.mouse.move(box.x + box.width * 0.5, y)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width + 300, y)
    await page.mouse.up()
    await expect(page.getByTestId('volume-value')).toHaveText('Volume: 100')
  },
  async (page: Page) => {
    const off = page.getByTestId('off')
    await expect(off).toBeDisabled()
    const box = (await off.boundingBox())!
    await page.mouse.click(box.x + 12, box.y + box.height / 2)
    await expect(off).toHaveValue('70')
  },
]
