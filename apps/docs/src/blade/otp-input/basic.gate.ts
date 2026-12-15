import { expect, type Page } from '@playwright/test'

// Typing fills the boxes and finishes the code once; Backspace removes the last character; a paste is cleaned.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    const field = page.locator('.i-otp-input').first()
    const input = field.locator('input')
    const text = () => field.locator('[data-part="cell"]').allTextContents().then((cells) => cells.join(''))
    await input.click()
    await page.keyboard.type('123456')
    await expect.poll(text).toBe('123456')
    await expect(page.getByTestId('done')).toHaveText('Code entered: 123456')
    await page.keyboard.press('Backspace')
    await expect.poll(text).toBe('12345')
    await page.keyboard.press('Backspace')
    await page.keyboard.press('Backspace')
    await page.keyboard.press('Backspace')
    await page.keyboard.press('Backspace')
    await page.keyboard.press('Backspace')
    await expect.poll(text).toBe('')
  },
  async (page) => {
    const field = page.locator('.i-otp-input').first()
    await field.locator('input').evaluate((el) => {
      const data = new DataTransfer()
      data.setData('text', '98 76-54')
      el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
    })
    await expect.poll(() => field.locator('[data-part="cell"]').allTextContents().then((cells) => cells.join(''))).toBe('987654')
  },
]
