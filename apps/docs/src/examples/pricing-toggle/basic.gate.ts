import { expect, type Page } from '@playwright/test'

// The billing switch drives the prices; the plan cards drive the feature list, the highlight and the button.
const cycleRadio = (page: Page, name: string) => page.getByRole('radiogroup', { name: 'Billing cycle' }).getByRole('radio', { name })
const finalPrice = (page: Page, index: number) => page.locator('[data-part="plan"]').nth(index).locator('[data-part="final-text"]')

export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await cycleRadio(page, 'Yearly').click()
    await expect(cycleRadio(page, 'Yearly')).toHaveAttribute('aria-checked', 'true')
    // Assistive technology gets the final price, with its currency.
    await expect(finalPrice(page, 1)).toHaveText('$20')
    await expect(page.locator('[data-part="per-year"]').nth(1)).toHaveText('$240 per year')
  },
  async (page) => {
    await page.keyboard.press('ArrowLeft')
    await expect(cycleRadio(page, 'Monthly')).toHaveAttribute('aria-checked', 'true')
    await expect(cycleRadio(page, 'Monthly')).toBeFocused()
    await expect(finalPrice(page, 1)).toHaveText('$24')
    await expect(page.locator('[data-part="per-year"]').nth(1)).toBeHidden()
  },
  async (page) => {
    await page.getByRole('radio', { name: /Basic/ }).check({ force: true })
    await expect(page.getByTestId('start')).toHaveText('Start with Basic')
    await expect(page.getByText('40 basic templates')).toBeVisible()
    await expect(page.getByText('Priority support')).toBeHidden()
    // The highlight sits exactly on the chosen card.
    await expect
      .poll(async () => {
        const card = (await page.locator('[data-part="plan"]').first().boundingBox())!
        const glow = (await page.locator('[data-part="highlight"]').boundingBox())!
        return Math.abs(card.y - glow.y) + Math.abs(card.height - glow.height)
      })
      .toBeLessThan(1)
  },
  // The plans are native radio buttons: an arrow key moves the choice.
  async (page) => {
    await page.getByRole('radio', { name: /Basic/ }).focus()
    await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('radio', { name: /Pro/ })).toBeChecked()
    await expect(page.getByTestId('start')).toHaveText('Start with Pro')
  },
]
