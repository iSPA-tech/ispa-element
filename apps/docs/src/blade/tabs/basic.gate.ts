import { expect, type Page } from '@playwright/test'

const tab = (page: Page, name: string | RegExp) => page.getByRole('tablist', { name: 'Account sections' }).getByRole('tab', { name })

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // Tab lands on the chosen tab. Arrow keys move the focus past the disabled tab and wrap; the choice stays.
  async (page) => {
    await page.keyboard.press('Tab')
    await expect(tab(page, 'Profile')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(tab(page, 'Security')).toBeFocused()
    await expect(tab(page, 'Profile')).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('End')
    await expect(tab(page, /Team/)).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(tab(page, 'Profile')).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(tab(page, /Team/)).toBeFocused()
    await page.keyboard.press('Home')
    await expect(tab(page, 'Profile')).toBeFocused()
  },
  // Enter chooses the focused tab; the panel and the change counter follow.
  async (page) => {
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await expect(tab(page, 'Security')).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByTestId('body-security')).toBeVisible()
    await expect(page.getByTestId('state')).toHaveText('Chosen: security, changes: 1')
    // Space chooses too.
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press(' ')
    await expect(page.getByTestId('state')).toHaveText('Chosen: team, changes: 2')
  },
  // A click on the disabled tab changes nothing. A panel keeps its state while hidden.
  async (page) => {
    await tab(page, 'Billing').click({ force: true })
    await expect(page.getByTestId('state')).toHaveText('Chosen: team, changes: 2')
    await tab(page, 'Profile').click()
    await page.getByTestId('draft').fill('kept')
    await tab(page, 'Security').click()
    await expect(page.getByTestId('draft')).toBeHidden()
    await tab(page, 'Profile').click()
    await expect(page.getByTestId('draft')).toHaveValue('kept')
  },
]
