import { expect, type Page } from '@playwright/test'

// The billing switch drives the prices; the plan cards drive the feature list and the button.
const cycleRadio = (page: Page, name: string) => page.getByRole('radiogroup', { name: 'Chu kỳ thanh toán' }).getByRole('radio', { name })

export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await cycleRadio(page, 'Theo năm (tiết kiệm 20%)').click()
    await expect(cycleRadio(page, 'Theo năm (tiết kiệm 20%)')).toHaveAttribute('aria-checked', 'true')
    // Assistive technology gets the final price, formatted for vi-VN.
    await expect(page.locator('[data-part="final-text"]').nth(1)).toHaveText('333.000')
    await expect(page.getByTestId('per-year').nth(1)).toHaveText('3.996.000 ₫ / năm')
  },
  async (page) => {
    await page.keyboard.press('ArrowLeft')
    await expect(cycleRadio(page, 'Theo tháng')).toHaveAttribute('aria-checked', 'true')
    await expect(cycleRadio(page, 'Theo tháng')).toBeFocused()
    await expect(page.locator('[data-part="final-text"]').nth(1)).toHaveText('399.000')
  },
  async (page) => {
    await page.getByRole('radio', { name: /Cơ bản/ }).check({ force: true })
    await expect(page.getByTestId('start')).toHaveText('Bắt đầu với gói Cơ bản')
    await expect(page.getByText('40 mẫu cơ bản')).toBeVisible()
  },
]
