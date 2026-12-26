import { expect, type Page } from '@playwright/test'

const demo = (page: Page) => page.getByRole('dialog', { name: 'Demo' })
const message = (page: Page, text: string) => demo(page).getByText(text, { exact: true })

// Rotation runs unless the OS asks for reduced motion; then there is no pause button and nothing turns over by itself.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  // Only the current message is in the page for a reader; the others are hidden.
  async (page) => {
    await expect(page.getByRole('region', { name: 'News' })).toBeVisible()
    await page.getByRole('button', { name: 'Start the demo' }).click()
    await expect(message(page, 'Free delivery all week')).toBeVisible()
    await expect(message(page, 'The new collection is in store')).toBeHidden()
    const live = await page.evaluate(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
    if (!live) {
      await expect(demo(page).getByRole('button', { name: 'Pause' })).toHaveCount(0)
      await page.waitForTimeout(1800)
      await expect(message(page, 'Free delivery all week')).toBeVisible()
      return
    }
    await expect(message(page, 'The new collection is in store')).toBeVisible()
    await expect(message(page, 'Free delivery all week')).toBeHidden()
  },
  // The pointer over the banner pauses it.
  async (page) => {
    if ((await demo(page).getByRole('button', { name: 'Pause' }).count()) === 0) return
    await demo(page).hover()
    const before = await demo(page).locator('[data-current="true"]').textContent()
    await page.waitForTimeout(1800)
    expect(await demo(page).locator('[data-current="true"]').textContent()).toBe(before)
    await page.mouse.move(5, 300)
  },
  // The pause button stops it for good; previous and next still move it and the new message is announced once.
  async (page) => {
    const pause = demo(page).getByRole('button', { name: 'Pause' })
    if ((await pause.count()) > 0) {
      await pause.click()
      await expect(demo(page).getByRole('button', { name: 'Play' })).toBeVisible()
      await page.mouse.move(5, 300)
      const before = await demo(page).locator('[data-current="true"]').textContent()
      await page.waitForTimeout(1800)
      expect(await demo(page).locator('[data-current="true"]').textContent()).toBe(before)
    }
    await demo(page).getByRole('button', { name: 'Next message' }).click()
    const now = (await demo(page).locator('[data-current="true"]').textContent()) ?? ''
    await expect(demo(page).locator('[data-part="live"]')).toHaveText(now)
    await demo(page).getByRole('button', { name: 'Previous message' }).click()
    await expect(demo(page).locator('[data-part="live"]')).not.toHaveText(now)
  },
]
