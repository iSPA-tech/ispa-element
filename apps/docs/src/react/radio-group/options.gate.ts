import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: the arrow keys move and choose, and skip the disabled option. */
export const gateActions = [
  async (page: Page) => {
    await page.getByLabel('Draft').focus()
    await page.keyboard.press('ArrowDown')
    await expect(page.getByTestId('status')).toHaveText('Status: published')
    await expect(page.getByLabel('Published')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(page.getByTestId('status')).toHaveText('Status: draft')
  },
]
