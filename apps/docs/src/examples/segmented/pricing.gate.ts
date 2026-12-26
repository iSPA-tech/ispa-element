import { expect, type Page } from '@playwright/test'

// The billing switch drives the prices; the plan cards drive the feature list and the button.
const cycleRadio = (page: Page, name: string) => page.getByRole('radiogroup', { name: 'Billing cycle' }).getByRole('radio', { name })

export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await cycleRadio(page, 'Yearly (save 20%)').click()
    await expect(cycleRadio(page, 'Yearly (save 20%)')).toHaveAttribute('aria-checked', 'true')
    // Assistive technology gets the final price.
    await expect(page.locator('[data-part="final-text"]').nth(1)).toHaveText('20')
    await expect(page.getByTestId('per-year').nth(1)).toHaveText('$240 per year')
  },
  async (page) => {
    await page.keyboard.press('ArrowLeft')
    await expect(cycleRadio(page, 'Monthly')).toHaveAttribute('aria-checked', 'true')
    await expect(cycleRadio(page, 'Monthly')).toBeFocused()
    await expect(page.locator('[data-part="final-text"]').nth(1)).toHaveText('25')
  },
  async (page) => {
    await page.getByRole('radio', { name: /Basic/ }).check({ force: true })
    await expect(page.getByTestId('start')).toHaveText('Start with Basic')
    await expect(page.getByText('40 basic templates')).toBeVisible()
  },
]
