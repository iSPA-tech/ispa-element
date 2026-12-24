import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: the buttons step and stop at the limits, and a large field fits its column. */
export const gateActions = [
  async (page: Page) => {
    const field = page.getByTestId('quantity')
    const value = page.getByTestId('quantity-value')
    const plus = page.getByRole('button', { name: 'Increase' }).first()
    const minus = page.getByRole('button', { name: 'Decrease' }).first()
    await plus.click()
    await expect(value).toHaveText('Quantity: 3')
    await expect(plus).toBeDisabled()
    await expect(minus).toBeEnabled()
    await minus.click()
    await minus.click()
    await expect(value).toHaveText('Quantity: 1')
    await expect(minus).toBeDisabled()
    // A typed value out of range is clamped when the field is left.
    await field.fill('40')
    await page.keyboard.press('Tab')
    await expect(field).toHaveValue('3')
  },
  async (page: Page) => {
    const column = await page.getByTestId('column').boundingBox()
    const wide = await page.getByTestId('wide').locator('xpath=ancestor::span[contains(concat(" ",@class," ")," ispa-input-number ")]').boundingBox()
    expect(wide!.width).toBeLessThanOrEqual(column!.width + 0.5)
    expect(wide!.height).toBe(40)
    // The buttons are square, as tall as the field.
    const button = await page.getByRole('button', { name: 'Increase' }).nth(1).boundingBox()
    expect(button!.width).toBeCloseTo(button!.height, 0)
  },
]
