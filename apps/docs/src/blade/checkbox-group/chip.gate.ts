import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: a chip toggles by its label, and at the limit the others are disabled with a text that says why. */
export const gateActions = [
  async (page: Page) => {
    await page.getByText('Ưu đãi', { exact: true }).first().click()
    await expect(page.getByTestId('chosen')).toHaveText('Chosen: 2')
    await page.getByText('Ưu đãi', { exact: true }).first().click()
    await expect(page.getByTestId('chosen')).toHaveText('Chosen: 1')
  },
  async (page: Page) => {
    const second = page.getByRole('group', { name: 'Chips, at most two' })
    await second.getByText('Sự kiện', { exact: true }).click()
    await expect(second.getByText('You can choose up to 2')).toBeVisible()
    await expect(second.getByLabel('Ưu đãi')).toBeDisabled()
    // Unticking one frees the rest and takes the text away.
    await second.getByText('Sự kiện', { exact: true }).click()
    await expect(second.getByLabel('Ưu đãi')).toBeEnabled()
    await expect(second.getByText('You can choose up to 2')).toHaveCount(0)
  },
]
