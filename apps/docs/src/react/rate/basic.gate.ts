import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: the pointer, the keyboard, half stars, and the read-only image. */
export const gateActions = [
  async (page: Page) => {
    const score = page.getByTestId('score')
    await score.locator('[data-star="5"]').click()
    await expect(page.getByTestId('score-value')).toHaveText('Score: 5')
    // The same star again clears it.
    await score.locator('[data-star="5"]').click()
    await expect(page.getByTestId('score-value')).toHaveText('Score: 0')
    // The pointer previews the score under it and the real score comes back when it leaves.
    await score.locator('[data-star="2"]').hover()
    await expect(score.locator('[data-star="2"]')).toHaveAttribute('data-fill', 'full')
    await page.mouse.move(0, 0)
    await expect(score.locator('[data-star="2"]')).toHaveAttribute('data-fill', 'none')
  },
  async (page: Page) => {
    const score = page.getByTestId('score')
    await score.focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await expect(page.getByTestId('score-value')).toHaveText('Score: 2')
    await expect(score).toHaveAttribute('aria-valuetext', '2 of 5 stars')
    await page.keyboard.press('End')
    await expect(page.getByTestId('score-value')).toHaveText('Score: 5')
    await page.keyboard.press('Home')
    await expect(page.getByTestId('score-value')).toHaveText('Score: 0')
  },
  async (page: Page) => {
    const half = page.getByTestId('half')
    await half.locator('[data-star="4"] [data-half]').click()
    await expect(page.getByTestId('half-value')).toHaveText('Half: 3.5')
    // allowClear is false: the same half star keeps the score.
    await half.locator('[data-star="4"] [data-half]').click()
    await expect(page.getByTestId('half-value')).toHaveText('Half: 3.5')
    await page.mouse.move(0, 0)
    // Half of the fourth star is filled: the fill is half as wide as the star.
    const filled = await half.locator('[data-star="4"] > span').first().evaluate((el) => el.getBoundingClientRect().width / el.parentElement!.getBoundingClientRect().width)
    expect(filled).toBeCloseTo(0.5, 1)
  },
  async (page: Page) => {
    const read = page.getByTestId('read')
    await expect(read.getByRole('img', { name: '4.5 of 5 stars' })).toBeVisible()
    await expect(read.getByRole('img', { name: '1 of 3 stars' })).toBeVisible()
    // The stars are as large as the text around them.
    const sizes = await read.locator('.ispa-rate').evaluateAll((els) => els.map((el) => Math.round(el.querySelector('[data-star]')!.getBoundingClientRect().width)))
    expect(sizes).toEqual([16, 14, 12])
  },
]
