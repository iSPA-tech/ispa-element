import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: type, choose a suggestion with the keyboard, and keep free text. */
export const gateActions = [
  async (page: Page) => {
    const name = page.getByTestId('name')
    await name.fill('ngu')
    await expect(page.getByRole('option')).toHaveCount(2)
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('name-value')).toHaveText('Name: Nguyễn Thị Bình')
    await expect(page.getByRole('listbox')).toHaveCount(0)
  },
  async (page: Page) => {
    const name = page.getByTestId('name')
    await name.fill('Một cái tên khác')
    await expect(page.getByRole('listbox')).toHaveCount(0)
    await expect(page.getByTestId('name-value')).toHaveText('Name: Một cái tên khác')
    expect((await page.locator('.i-auto-complete').first().boundingBox())?.height).toBe(32)
  },
]
