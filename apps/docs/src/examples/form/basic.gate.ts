import { expect, type Page } from '@playwright/test'

const messages = (page: Page) => page.getByRole('main').locator('.i-form-item [data-part="help"]')

/** Scripted actions for the gate: a failed submit focuses the first field in error, a valid one saves. */
export const gateActions = [
  async (page: Page) => {
    await page.getByTestId('save').click()
    await expect(page.getByTestId('result')).toHaveText('2 field(s) to fix')
    await expect(page.getByTestId('name')).toBeFocused()
    await expect(page.getByTestId('name')).toHaveAttribute('aria-invalid', 'true')
    await expect(messages(page).first()).toHaveText('Enter the parish name')
  },
  async (page: Page) => {
    await page.getByTestId('email').fill('not-an-email')
    await page.getByTestId('email').blur()
    await expect(messages(page).filter({ hasText: 'This is not an email address' })).toBeVisible()
    await page.getByTestId('email').fill('cha.xu@example.org')
    await page.getByTestId('email').blur()
    await page.getByTestId('name').fill('Giáo xứ Phú Cam')
    await page.getByTestId('city').fill('Huế')
    await page.getByTestId('save').click()
    await expect(page.getByTestId('result')).toContainText('Saved')
    await expect(messages(page)).toHaveCount(0)
  },
]
