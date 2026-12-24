import { expect, type Page } from '@playwright/test'

/** How much of each star is filled. */
const fills = (page: Page, name: string) =>
  page
    .getByRole('radiogroup', { name })
    .locator('.ispa-rate__star')
    .evaluateAll((stars) =>
      stars.map((star) => {
        const fill = star.querySelector('.ispa-rate__fill')!
        return getComputedStyle(fill).display === 'none' ? 0 : Math.round((10 * fill.getBoundingClientRect().width) / star.getBoundingClientRect().width) / 10
      }),
    )

/** Scripted actions for the gate: the pointer, its preview, the keyboard, half stars, and the read-only image. */
export const gateActions = [
  async (page: Page) => {
    const score = page.getByRole('radiogroup', { name: 'Give a score' })
    await score.locator('.ispa-rate__star').nth(4).click()
    await expect(page.getByTestId('score-value')).toHaveText('Score: 5')
    // The pointer previews the score under it, and the real score comes back when it leaves.
    await score.locator('.ispa-rate__star').nth(1).hover()
    await expect.poll(() => fills(page, 'Give a score')).toEqual([1, 1, 0, 0, 0])
    await page.mouse.move(0, 0)
    await expect.poll(() => fills(page, 'Give a score')).toEqual([1, 1, 1, 1, 1])
  },
  async (page: Page) => {
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await expect(page.getByTestId('score-value')).toHaveText('Score: 3')
    await expect(page.getByRole('radio', { name: '3 of 5 stars' }).first()).toBeFocused()
    await expect.poll(() => fills(page, 'Give a score')).toEqual([1, 1, 1, 0, 0])
  },
  async (page: Page) => {
    const half = page.getByRole('radiogroup', { name: 'Half stars, and no clearing' })
    await half.locator('.ispa-rate__star').nth(3).locator('.ispa-rate__half').click()
    await expect(page.getByTestId('half-value')).toHaveText('Half: 3.5')
    await page.mouse.move(0, 0)
    await expect.poll(() => fills(page, 'Half stars, and no clearing')).toEqual([1, 1, 1, 0.5, 0])
  },
  async (page: Page) => {
    const read = page.getByTestId('read')
    await expect(read.getByRole('img', { name: '4.5 of 5 stars' })).toBeVisible()
    // The stars are as large as the text around them.
    const sizes = await read.locator('.ispa-rate').evaluateAll((els) => els.map((el) => Math.round(el.querySelector('.ispa-rate__star')!.getBoundingClientRect().width)))
    expect(sizes).toEqual([16, 14, 12])
  },
]
