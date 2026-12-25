import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: each label names its field, and the field says its state. */
export const gateActions = [
  async (page: Page) => {
    await page.getByText('With extra').click()
    await expect(page.getByLabel('With extra')).toBeFocused()
    await expect(page.getByLabel('With extra')).toHaveAccessibleDescription('Shown under the field.')
    await expect(page.getByLabel('Error')).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByLabel('Error')).toHaveAccessibleDescription('Enter the city')
  },
]
