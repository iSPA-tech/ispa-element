import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: the keyboard, a press and a drag with the mouse, and the disabled slider. */
export const gateActions = [
  async (page: Page) => {
    const handle = page.getByTestId('scale')
    await handle.focus()
    await expect(handle).toHaveAttribute('aria-valuenow', '3')
    await page.keyboard.press('ArrowRight')
    await expect(page.getByTestId('scale-value')).toHaveText('Answer: 4')
    await page.keyboard.press('End')
    await expect(page.getByTestId('scale-value')).toHaveText('Answer: 5')
    await page.keyboard.press('Home')
    await expect(page.getByTestId('scale-value')).toHaveText('Answer: 1')
    // The value bubble shows with the keyboard focus.
    await expect(handle.locator('[data-part="tooltip"]')).toBeVisible()
  },
  async (page: Page) => {
    const volume = page.getByTestId('volume')
    // The test id is on the handle; the rail is the root around it.
    const box = (await page.locator('.ispa-slider', { has: volume }).boundingBox())!
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height / 2)
    await page.mouse.down()
    await expect(page.getByTestId('volume-value')).toHaveText('Volume: 50')
    await page.mouse.move(box.x + box.width * 0.83, box.y + 200) // drags on even when the pointer leaves the rail
    await expect(page.getByTestId('volume-value')).toHaveText('Volume: 80')
    await expect(page.getByTestId('volume-done')).toHaveText('Finished at:')
    await page.mouse.up()
    await expect(page.getByTestId('volume-done')).toHaveText('Finished at: 80')
    await expect(volume).toBeFocused()
    // Dragged past the end: the maximum.
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width + 300, box.y + box.height / 2)
    await page.mouse.up()
    await expect(page.getByTestId('volume-value')).toHaveText('Volume: 100')
  },
  async (page: Page) => {
    const off = page.getByTestId('off')
    await expect(off).toHaveAttribute('aria-disabled', 'true')
    await expect(off).toHaveAttribute('aria-valuenow', '70')
    const box = (await page.locator('.ispa-slider', { has: off }).boundingBox())!
    await page.mouse.click(box.x + 5, box.y + box.height / 2)
    await expect(off).toHaveAttribute('aria-valuenow', '70')
  },
]
