import { expect, type Locator, type Page } from '@playwright/test'

const colorOf = (label: Locator) => label.evaluate((el) => getComputedStyle(el).color)

/** Scripted actions for the gate: the pointer, the arrow keys of the radios, half stars, and the read-only image. */
export const gateActions = [
  async (page: Page) => {
    const score = page.getByTestId('score')
    await score.locator('[data-star="5"]').click()
    await expect(page.getByTestId('score-value')).toHaveText('Score: 5')
    // The same star again clears it (the clear radio is chosen).
    await score.locator('[data-star="5"]').click()
    await expect(page.getByTestId('score-value')).toHaveText('Score: 0')
    // The pointer previews the stars up to the one under it, and they go back when it leaves.
    // The pointer is still over star 5: take it away so the colour read is the resting one.
    await page.mouse.move(0, 0)
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState === 'finished'), null, { polling: 'raf' })
    const empty = await colorOf(score.locator('[data-star="3"]'))
    await score.locator('[data-star="2"]').hover()
    await expect.poll(() => colorOf(score.locator('[data-star="1"]'))).not.toBe(empty)
    await expect.poll(() => colorOf(score.locator('[data-star="2"]'))).not.toBe(empty)
    expect(await colorOf(score.locator('[data-star="3"]'))).toBe(empty)
    await page.mouse.move(0, 0)
    await expect.poll(() => colorOf(score.locator('[data-star="2"]'))).toBe(empty)
  },
  async (page: Page) => {
    const score = page.getByTestId('score')
    // The chosen radio is the tab stop; the arrow keys of a radio group move and choose.
    await score.locator('[data-zero]').focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await expect(page.getByTestId('score-value')).toHaveText('Score: 2')
    await expect(score.getByRole('radio', { name: '2 of 5 stars' })).toBeChecked()
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await expect(page.getByTestId('score-value')).toHaveText('Score: 0')
  },
  async (page: Page) => {
    const half = page.getByTestId('half')
    await half.locator('[data-value="3.5"]').click()
    await expect(page.getByTestId('half-value')).toHaveText('Half: 3.5')
    // allowClear is false: the same half star keeps the score.
    await half.locator('[data-value="3.5"]').click()
    await expect(page.getByTestId('half-value')).toHaveText('Half: 3.5')
    await page.mouse.move(0, 0)
    // The left half of the fourth star is filled and its right half is not.
    const filled = await colorOf(half.locator('[data-value="3.5"]'))
    expect(await colorOf(half.locator('[data-value="4"]'))).not.toBe(filled)
    const box = (await half.locator('[data-value="3.5"]').boundingBox())!
    expect(box.width / box.height).toBeCloseTo(0.5, 1)
  },
  async (page: Page) => {
    const read = page.getByTestId('read')
    await expect(read.getByRole('img', { name: '4.5 of 5 stars' })).toBeVisible()
    await expect(read.getByRole('img', { name: '1 of 3 stars' })).toBeVisible()
    // The stars are as large as the text around them.
    const sizes = await read.locator('.i-rate').evaluateAll((els) => els.map((el) => Math.round(el.querySelector('[data-star]')!.getBoundingClientRect().width)))
    expect(sizes).toEqual([16, 14, 12])
  },
]
