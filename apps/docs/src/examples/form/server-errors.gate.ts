import { expect, type Page } from '@playwright/test'

// The errors of a 422 answer stand at their fields; each goes with an edit of its field, and what has no field is told below the form.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.getByTestId('save').click()
    await expect(page.getByTestId('title')).toBeFocused()
    await expect(page.getByTestId('title')).toHaveAccessibleDescription(/already taken\. Choose another title/)
    await expect(page.getByTestId('copy-2')).toHaveAccessibleDescription('Copy A-2 belongs to another book.')
    await expect(page.getByTestId('copy-1')).not.toHaveAttribute('aria-invalid')
    await expect(page.getByTestId('notice')).toHaveText('The budget of this month is spent.')
  },
  async (page) => {
    await page.getByTestId('title').fill('Dune Messiah')
    await expect(page.getByTestId('title')).not.toHaveAttribute('aria-invalid')
    await expect(page.getByTestId('copy-2')).toHaveAttribute('aria-invalid', 'true')
    await page.getByTestId('copy-2').fill('B-1')
    await page.getByTestId('save').click()
    await expect(page.getByTestId('notice')).toHaveText('Saved')
  },
]
