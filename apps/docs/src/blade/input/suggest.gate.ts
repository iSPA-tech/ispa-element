import { expect, type Page } from '@playwright/test'

const line = (page: Page, testid: string) => page.getByTestId(testid).locator('xpath=ancestor::*[contains(@class, "i-input")][1]').locator('[data-part="suggestion"]')

// A typo is offered after the field loses the focus; a correct address and an unknown domain get nothing; the button applies it.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    const email = page.getByTestId('email')
    await email.fill('name@gmail.com')
    await email.blur()
    await expect(line(page, 'email')).toHaveText('')
    await email.fill('name@company.vn')
    await email.blur()
    await expect(line(page, 'email')).toHaveText('')
  },
  async (page) => {
    const email = page.getByTestId('email')
    await email.fill('name@gmial.com')
    // Not before the field loses the focus.
    await expect(line(page, 'email')).toHaveText('')
    await email.blur()
    await expect(line(page, 'email')).toHaveText('Did you mean name@gmail.com?')
    await expect(email).toHaveValue('name@gmial.com')
    await expect(email).not.toHaveAttribute('aria-invalid', 'true')
  },
  async (page) => {
    await page.getByRole('button', { name: 'name@gmail.com' }).click()
    await expect(page.getByTestId('email')).toHaveValue('name@gmail.com')
    await expect(page.getByTestId('email')).toBeFocused()
    await expect(line(page, 'email')).toHaveText('')
  },
  // A list of its own replaces the default one.
  async (page) => {
    const work = page.getByTestId('work')
    await work.fill('name@gmial.com')
    await work.blur()
    await expect(line(page, 'work')).toHaveText('')
    await work.fill('name@compny.vn')
    await work.blur()
    await expect(line(page, 'work')).toHaveText('Did you mean name@company.vn?')
  },
]
