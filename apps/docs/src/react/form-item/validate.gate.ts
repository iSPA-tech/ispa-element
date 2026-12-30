import { expect, type Page } from '@playwright/test'

const email = (page: Page) => page.getByLabel('Email')
const password = (page: Page) => page.locator('input[name="password"]')
const send = (page: Page) => page.getByRole('button', { name: 'Create account' })

/** Scripted actions for the gate: a check on blur, a refused submit, an error of the server, and a form that is sent. */
export const gateActions = [
  async (page: Page) => {
    await email(page).fill('not-an-email')
    await expect(email(page)).not.toHaveAttribute('aria-invalid', 'true')
    await email(page).blur()
    await expect(email(page)).toHaveAttribute('aria-invalid', 'true')
    await expect(email(page)).toHaveAccessibleDescription(/^An email looks like name@example.com/)
    await email(page).fill('taken@example.com')
    await expect(email(page)).not.toHaveAttribute('aria-invalid', 'true')
  },
  // The email is right, so the first error is the password.
  async (page: Page) => {
    await email(page).press('Enter')
    await expect(password(page)).toBeFocused()
    await expect(password(page)).toHaveAccessibleDescription('Enter a password')
  },
  async (page: Page) => {
    await password(page).fill('long enough')
    await password(page).press('Enter')
    await expect(send(page)).toHaveAttribute('aria-busy', 'true')
    await expect(email(page)).toBeFocused()
    await expect(email(page)).toHaveAccessibleDescription(/^This email already has an account/)
    // The server's answer stays until the text changes.
    await email(page).blur()
    await expect(email(page)).toHaveAttribute('aria-invalid', 'true')
  },
  async (page: Page) => {
    await email(page).fill('new@example.com')
    await send(page).click()
    await expect(page.getByRole('status')).toHaveText('Account created')
    await expect(page.getByRole('alert')).toHaveCount(0)
  },
]
