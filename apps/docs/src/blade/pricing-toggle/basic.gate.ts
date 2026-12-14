import { expect, type Page } from '@playwright/test'

// The billing switch drives the prices; the plan cards drive the feature list, the highlight and the button.
const cycleRadio = (page: Page, name: string) => page.getByRole('radiogroup', { name: 'Chu kỳ thanh toán' }).getByRole('radio', { name })
const finalPrice = (page: Page, index: number) => page.locator('[data-part="plan"]').nth(index).locator('[data-part="final-text"]')
// The no-break space ICU puts before the currency sign reads as a plain space here.
const text = async (page: Page, selector: string) => ((await page.locator(selector).textContent()) ?? '').replace(/ /g, ' ').trim()

export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await cycleRadio(page, 'Theo năm').click()
    await expect(cycleRadio(page, 'Theo năm')).toHaveAttribute('aria-checked', 'true')
    // Assistive technology gets the final price, formatted for Vietnamese.
    await expect(finalPrice(page, 1)).toHaveText(/^333\.000\s₫$/)
    await expect.poll(() => text(page, '[data-part="plan"]:nth-of-type(2) [data-part="per-year"]')).toBe('3.996.000 ₫ mỗi năm')
  },
  async (page) => {
    await page.keyboard.press('ArrowLeft')
    await expect(cycleRadio(page, 'Theo tháng')).toHaveAttribute('aria-checked', 'true')
    await expect(cycleRadio(page, 'Theo tháng')).toBeFocused()
    await expect(finalPrice(page, 1)).toHaveText(/^399\.000\s₫$/)
    await expect(page.locator('[data-part="per-year"]').nth(1)).toBeHidden()
  },
  async (page) => {
    await page.getByRole('radio', { name: /Cơ bản/ }).check({ force: true })
    await expect(page.getByTestId('start')).toHaveText('Bắt đầu với gói Cơ bản')
    await expect(page.getByText('40 mẫu cơ bản')).toBeVisible()
    await expect(page.getByText('Hỗ trợ ưu tiên')).toBeHidden()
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
    await page.getByRole('radio', { name: /Cơ bản/ }).focus()
    await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('radio', { name: /Pro/ })).toBeChecked()
    await expect(page.getByTestId('start')).toHaveText('Bắt đầu với gói Pro')
  },
]
