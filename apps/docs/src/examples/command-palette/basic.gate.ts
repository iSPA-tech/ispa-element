import { expect, type Page } from '@playwright/test'

// The hotkey opens it, typing without accents finds a result with accents, Enter chooses it and closes the dialog.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    const input = page.getByRole('combobox')
    await page.keyboard.press('Control+k')
    await expect(input).toBeFocused()
    await expect(page.getByRole('option')).toHaveCount(12)
    await page.keyboard.type('dao')
    await expect(page.getByRole('option')).toHaveCount(1)
    await page.keyboard.press('Enter')
    await expect(input).toBeHidden()
    await expect(page.getByTestId('chosen')).toHaveText('Chosen: Đào tạo nhân viên')
  },
]
