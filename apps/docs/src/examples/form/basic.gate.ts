import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: a failed submit focuses the first field in error, a valid one saves. */
export const gateActions = [
  async (page: Page) => {
    await page.getByTestId('save').click()
    await expect(page.getByTestId('result')).toHaveText('2 field(s) to fix')
    await expect(page.getByTestId('name')).toBeFocused()
    await expect(page.getByTestId('name')).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByRole('main').getByRole('alert').first()).toHaveText('Enter the parish name')
  },
  async (page: Page) => {
    await page.getByTestId('email').fill('not-an-email')
    await page.getByTestId('email').blur()
    await expect(page.getByRole('main').getByRole('alert').filter({ hasText: 'This is not an email address' })).toBeVisible()
    await page.getByTestId('email').fill('cha.xu@example.org')
    await page.getByTestId('email').blur()
    await page.getByTestId('name').fill('Giáo xứ Phú Cam')
    await page.getByTestId('city').fill('Huế')
    await page.getByTestId('save').click()
    await expect(page.getByTestId('result')).toContainText('Saved')
    await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0)
  },
]
