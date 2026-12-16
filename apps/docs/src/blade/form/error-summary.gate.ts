import { expect, type Page } from '@playwright/test'

const links = (page: Page) => page.locator('[data-part="summary-link"]')

// The server page after a failed save: the box is first, and the focus is on its heading. Each link shows its field.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await expect(page.locator('[data-part="summary-title"]')).toBeFocused()
    await expect(page.locator('[data-part="summary-title"]')).toHaveText('Please fix these fields')
    await expect(links(page)).toHaveText(['Title', 'Web address'])
    await expect(page.locator('[data-part="summary"]')).toContainText('Enter a web address')
  },
  // The field in the closed section: the link opens the section and focuses the field.
  async (page) => {
    await expect(page.getByTestId('slug')).toBeHidden()
    await links(page).nth(1).click()
    await expect(page.getByTestId('slug')).toBeVisible()
    await expect(page.getByTestId('slug')).toBeFocused()
  },
  async (page) => {
    await links(page).nth(0).click()
    await expect(page.getByTestId('title')).toBeFocused()
  },
]
