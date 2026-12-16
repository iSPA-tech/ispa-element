import { expect, type Page } from '@playwright/test'

// Drawn means the clip is open: no clip at all (no motion layer) or an inset that only reaches outward.
const drawn = (page: Page, testid: string) =>
  page
    .getByTestId(testid)
    .locator('[data-part="annotation"]')
    .evaluateAll((list) => list.map((el) => { const c = getComputedStyle(el).clipPath; return c === 'none' || /^inset\(-[\d.]+px\)$/.test(c) }))

// The text is never changed. A mark on screen at load is drawn at once; one below the fold waits, then opens and ends complete.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await expect(page.getByTestId('first')).toContainText('Ship the important part first.')
    await expect.poll(() => drawn(page, 'first')).toEqual([true])
  },
  async (page) => {
    await page.getByTestId('marks').scrollIntoViewIfNeeded()
    await expect(page.getByTestId('marks')).toContainText('Marks: underline circle box highlight')
    await expect(page.getByTestId('marks').locator('[data-part="annotation"]')).toHaveCount(4)
    await expect.poll(() => drawn(page, 'marks')).toEqual([true, true, true, true])
  },
]
