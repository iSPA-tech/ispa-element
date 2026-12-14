import { expect, type Page } from '@playwright/test'

const panel = (page: Page) => page.getByRole('dialog')

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // Hover opens after a short delay and leaving closes it.
  async (page) => {
    await page.getByRole('button', { name: 'Hover' }).hover()
    await expect(panel(page)).toHaveAccessibleName('Columns')
    await page.mouse.move(0, 0)
    await expect(panel(page)).toHaveCount(0)
  },
  // Click toggles; a button inside closes it; Escape returns the focus.
  async (page) => {
    const trigger = page.getByRole('button', { name: 'Click' })
    await trigger.click()
    await expect(page.getByTestId('state')).toHaveText('open')
    await panel(page).getByRole('button', { name: 'Close' }).click()
    await expect(page.getByTestId('state')).toHaveText('closed')
    await trigger.click()
    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
    await expect(trigger).toBeFocused()
  },
  // Focus opens the focus popover.
  async (page) => {
    await page.getByRole('textbox', { name: 'Focus me' }).focus()
    await expect(panel(page)).toContainText('Shown while the field has the focus.')
  },
]
