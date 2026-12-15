import { expect, type Page } from '@playwright/test'

const opacities = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity))

// Below the fold the effect waits; on arrival it plays and ends fully visible. The headline on screen is never hidden.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    // Without JavaScript the whole page text is there and nothing is hidden (the effect needs a script to start).
    const bare = await page.context().browser()!.newContext({ javaScriptEnabled: false })
    const plain = await bare.newPage()
    await plain.goto(page.url())
    for (const word of await plain.locator('[data-part="word"]').all()) expect(await word.evaluate((el) => getComputedStyle(el).opacity)).toBe('1')
    await expect(plain.getByTestId('words')).toContainText('Every word rises into place, one after another')
    await expect(plain.getByTestId('mask')).toContainText('A title that rises out of a mask')
    await bare.close()
  },
  async (page) => {
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Build sites that feel alive')
    expect(await opacities(page, 'h1 *')).not.toContain('0')
  },
  async (page) => {
    await page.getByTestId('words').scrollIntoViewIfNeeded()
    await expect(page.getByTestId('words').locator('[data-revealed]')).toHaveCount(1)
    await expect.poll(() => opacities(page, '[data-testid="words"] [data-part="word"]')).toEqual(Array(8).fill('1'))
    await expect(page.getByTestId('words')).toContainText('Every word rises into place, one after another')
  },
]

