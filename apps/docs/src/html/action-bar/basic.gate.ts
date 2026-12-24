import { expect, type Page } from '@playwright/test'

// Picking files opens the bar with the count; clearing the last pick closes it again.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    const bar = page.locator('.ispa-action-bar')
    await expect(bar).toBeHidden()
    const boxes = page.locator('input[type="checkbox"]')
    await boxes.nth(0).check()
    await boxes.nth(1).check()
    await expect(bar).toBeVisible()
    await expect(bar.locator('.ispa-action-bar__message')).toHaveText('2 selected')
    await boxes.nth(0).uncheck()
    await boxes.nth(1).uncheck()
    await expect(bar).toBeHidden()
  },
]
