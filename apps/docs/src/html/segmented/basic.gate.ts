import { expect, type Page } from '@playwright/test'

const group = (page: Page) => page.getByRole('radiogroup', { name: 'Reporting period' })
const radio = (page: Page, name: string) => group(page).getByRole('radio', { name })
const expectChosen = async (page: Page, name: string, value: string) => {
  await expect(radio(page, name)).toBeChecked()
  await expect(radio(page, name)).toBeFocused()
  await expect(page.getByTestId('period')).toHaveText(`Showing: ${value}`)
}

/** Scripted actions for the gate: the native radios take the keys, and the indicator slides to the chosen one. */
export const gateActions = [
  // Tab enters the group on the chosen option, and the arrow keys skip the disabled one.
  async (page: Page) => {
    await page.keyboard.press('Tab')
    await expect(radio(page, 'Week')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expectChosen(page, 'Month', 'month')
    await page.keyboard.press('ArrowRight')
    await expectChosen(page, 'Year', 'year')
  },
  async (page: Page) => {
    await expect
      .poll(async () => {
        const option = (await group(page).locator('label', { hasText: 'Year' }).boundingBox())!
        const indicator = (await group(page).locator('.ispa-segmented__indicator').boundingBox())!
        return Math.abs(option.x - indicator.x) + Math.abs(option.width - indicator.width)
      })
      .toBeLessThan(1)
    await page.keyboard.press('Tab')
    await expect(page.getByRole('radiogroup', { name: 'View' }).getByRole('radio', { name: 'List' })).toBeFocused()
  },
  // A press on the disabled option changes nothing.
  async (page: Page) => {
    await group(page).getByText('Quarter').click({ force: true })
    await expect(page.getByTestId('period')).toHaveText('Showing: year')
    await group(page).getByText('Week').click()
    await expect(radio(page, 'Week')).toBeChecked()
  },
]
