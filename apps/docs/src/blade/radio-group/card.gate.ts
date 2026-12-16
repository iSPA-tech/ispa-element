import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: a click anywhere on a card chooses it, the arrow keys move, a disabled card stays out. */
export const gateActions = [
  async (page: Page) => {
    await page.getByText('Một website, hỗ trợ qua email.').click()
    await expect(page.getByTestId('plan')).toHaveText('Plan: starter')
    await page.keyboard.press('ArrowDown')
    await expect(page.getByTestId('plan')).toHaveText('Plan: pro')
    // The disabled card is skipped: the next one is the first again.
    await page.keyboard.press('ArrowDown')
    await expect(page.getByTestId('plan')).toHaveText('Plan: starter')
  },
]
