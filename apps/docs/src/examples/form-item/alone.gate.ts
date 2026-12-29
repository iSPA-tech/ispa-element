import { expect, type Page } from '@playwright/test'

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // The names are those the browser computes: a label names its one control, and several controls as a group.
  async (page) => {
    await expect(page.getByRole('textbox', { name: 'City', exact: true })).toHaveValue('Paris')
    await expect(page.getByRole('textbox', { name: 'Code', exact: true })).toHaveAttribute('id', 'own-code')
    await expect(page.getByRole('combobox', { name: 'Country', exact: true })).toBeDisabled()
    const range = page.getByRole('group', { name: 'Distance', exact: true })
    await expect(range.getByRole('textbox', { name: 'From', exact: true })).toBeVisible()
    await expect(range.getByRole('textbox', { name: 'To', exact: true })).toBeVisible()
    await page.locator('label', { hasText: 'City' }).click()
    await expect(page.getByRole('textbox', { name: 'City', exact: true })).toBeFocused()
  },
]
