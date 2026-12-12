import { expect, type Page } from '@playwright/test'

// Real keys on the reporting-period group (Day, Week, Month, Quarter [disabled], Year), starting on Week.
const radio = (page: Page, name: string) => page.getByRole('radiogroup', { name: 'Reporting period' }).getByRole('radio', { name })
const expectChosen = async (page: Page, name: string, value: string) => {
  await expect(radio(page, name)).toHaveAttribute('aria-checked', 'true')
  await expect(radio(page, name)).toBeFocused()
  await expect(page.getByTestId('period')).toHaveText(`Showing: ${value}`)
}

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // Tab enters the group on the chosen option, not on the first one.
  async (page) => {
    await page.keyboard.press('Tab')
    await expect(radio(page, 'Week')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expectChosen(page, 'Month', 'month')
  },
  // ArrowRight skips the disabled Quarter; ArrowDown then wraps from Year to Day.
  async (page) => {
    await page.keyboard.press('ArrowRight')
    await expectChosen(page, 'Year', 'year')
    await page.keyboard.press('ArrowDown')
    await expectChosen(page, 'Day', 'day')
  },
  // ArrowLeft wraps back to Year; ArrowUp skips Quarter backwards.
  async (page) => {
    await page.keyboard.press('ArrowLeft')
    await expectChosen(page, 'Year', 'year')
    await page.keyboard.press('ArrowUp')
    await expectChosen(page, 'Month', 'month')
  },
  // Home and End.
  async (page) => {
    await page.keyboard.press('Home')
    await expectChosen(page, 'Day', 'day')
    await page.keyboard.press('End')
    await expectChosen(page, 'Year', 'year')
  },
  // The indicator sits exactly on the chosen option, and one Tab leaves the group.
  async (page) => {
    const group = page.getByRole('radiogroup', { name: 'Reporting period' })
    await expect
      .poll(async () => {
        const option = (await radio(page, 'Year').boundingBox())!
        const indicator = (await group.locator('[data-part="indicator"]').boundingBox())!
        return Math.abs(option.x - indicator.x) + Math.abs(option.width - indicator.width)
      })
      .toBeLessThan(1)
    await page.keyboard.press('Tab')
    await expect(page.getByRole('radiogroup', { name: 'View' }).getByRole('radio', { name: 'List' })).toBeFocused()
  },
  // A click on a disabled option changes nothing; a click on an enabled one selects it.
  async (page) => {
    await radio(page, 'Quarter').click({ force: true })
    await expect(page.getByTestId('period')).toHaveText('Showing: year')
    await radio(page, 'Week').click()
    await expect(radio(page, 'Week')).toHaveAttribute('aria-checked', 'true')
  },
]
