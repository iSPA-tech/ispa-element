import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: a press counts, a busy button keeps the focus and does nothing. */
export const gateActions = [
  async (page: Page) => {
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page.getByTestId('presses')).toHaveText('Presses: 1')
    const busy = page.getByRole('button', { name: 'Saving' })
    await busy.focus()
    await page.keyboard.press('Enter')
    await expect(busy).toBeFocused()
    await expect(busy).toHaveAttribute('aria-busy', 'true')
  },
]
