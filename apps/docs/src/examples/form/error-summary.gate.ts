import { expect, type Page } from '@playwright/test'

const links = (page: Page) => page.locator('[data-part="summary-link"]')

// A failed save puts a box first and moves the focus to its heading; each link shows its field.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.getByTestId('save').click()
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
  // Fixing a field takes it out of the box; fixing the last one removes the box.
  async (page) => {
    await page.getByTestId('slug').fill('hello')
    await expect(links(page)).toHaveText(['Title'])
    await page.getByTestId('title').fill('Hello')
    await expect(page.locator('[data-part="summary"]')).toHaveCount(0)
  },
]
