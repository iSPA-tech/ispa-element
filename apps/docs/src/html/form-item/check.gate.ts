import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: an empty form says what is missing under each field, and each message goes when its field is right. */
export const gateActions = [
  async (page: Page) => {
    await page.getByRole('button', { name: 'Send' }).click()
    const name = page.getByLabel('Name')
    await expect(name).toBeFocused()
    await expect(name).toHaveAttribute('aria-invalid', 'true')
    await expect(name).toHaveAccessibleDescription('Enter your name')
    await expect(page.locator('#check-mail-help')).toHaveText('Enter your email')
    await expect(page.locator('#check-city-help')).toHaveText('Choose a city')
    await expect(page.locator('#plan-help')).toHaveText('Choose a plan')
    await expect(page.locator('#check-note-help')).toHaveText('')
    await expect(page.getByTestId('sent')).toHaveText('Not sent')
  },
  async (page: Page) => {
    await page.getByLabel('Name').fill('Lan')
    // The hint of the field comes back.
    await expect(page.locator('#check-name-help')).toHaveText('As on your card.')
    await page.getByLabel('Email').fill('lan')
    await expect(page.locator('#check-mail-help')).toHaveText('An email looks like name@example.com')
    await page.getByLabel('Email').fill('lan@example.com')
    await expect(page.locator('#check-mail-help')).toHaveText('')
    await page.getByRole('combobox', { name: 'City' }).click()
    await page.getByRole('option', { name: 'Paris' }).click()
    await expect(page.locator('#check-city-help')).toHaveText('')
    await page.getByText('Yearly').click()
    await expect(page.locator('#plan-help')).toHaveText('')
    await expect(page.getByRole('radio', { name: 'Monthly' })).not.toHaveAttribute('aria-invalid')
    await page.getByRole('button', { name: 'Send' }).click()
    await expect(page.getByTestId('sent')).toHaveText('Sent: Lan | lan@example.com | paris | year |')
  },
  async (page: Page) => {
    await page.getByLabel('Name').fill('')
    await page.getByRole('button', { name: 'Send' }).click()
    await expect(page.locator('#check-name-help')).toHaveText('Enter your name')
    await page.getByRole('button', { name: 'Start again' }).click()
    await expect(page.locator('#check-name-help')).toHaveText('As on your card.')
    await expect(page.locator('.ispa-select__value')).toHaveText('Choose a city')
    await expect(page.locator('[aria-invalid]')).toHaveCount(0)
  },
]
