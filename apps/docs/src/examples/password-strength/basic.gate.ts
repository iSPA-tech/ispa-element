import { expect, type Page } from '@playwright/test'

const level = (page: Page) => page.locator('.i-password-strength [data-part="level"]')
const rule = (page: Page, id: string) => page.locator(`.i-password-strength [data-rule="${id}"]`)

// Nothing is said while the field is empty; typing moves the level up one rule at a time and ticks the checklist; a
// Vietnamese password counts its letters; clearing the field empties the level word again.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await expect(level(page)).toHaveText('')
    await expect(rule(page, 'length')).toHaveAttribute('data-met', 'false')
    await page.getByLabel('Password').fill('aaaaaaaa')
    await expect(level(page)).toHaveText('Weak')
    await expect(rule(page, 'lower')).toHaveAttribute('data-met', 'true')
    await expect(rule(page, 'upper')).toHaveAttribute('data-met', 'false')
    await page.getByLabel('Password').fill('Aaaaaaaa')
    await expect(level(page)).toHaveText('Fair')
    await page.getByLabel('Password').fill('Aaaaaaa1')
    await expect(level(page)).toHaveText('Good')
  },
  async (page) => {
    await page.getByLabel('Password').fill('Mậtkhẩu1!')
    await expect(level(page)).toHaveText('Strong')
    for (const id of ['length', 'lower', 'upper', 'number', 'symbol']) await expect(rule(page, id)).toHaveAttribute('data-met', 'true')
  },
  async (page) => {
    await page.getByLabel('Password').fill('')
    await expect(level(page)).toHaveText('')
    await expect(rule(page, 'symbol')).toHaveAttribute('data-met', 'false')
  },
]
