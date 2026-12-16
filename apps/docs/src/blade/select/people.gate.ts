import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: a username finds the person, the option is read with its description, and the field shows the label only. */
export const gateActions = [
  async (page: Page) => {
    const owner = page.getByTestId('owner')
    await owner.fill('binh.tr')
    const option = page.getByRole('option')
    await expect(option).toHaveCount(1)
    await expect(option).toHaveAccessibleName('Trần Thị Bình, binh.tran')
    await expect(owner).toHaveAttribute('aria-activedescendant', /.+/)
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('owner-value')).toHaveText('Owner: binh')
    const field = page.locator('.i-select', { has: owner })
    await expect(field.locator('[data-part="value"]')).toHaveText('Trần Thị Bình')
    await expect(field.locator('[data-part="value"] [data-part="option-description"]')).toHaveCount(0)
  },
  async (page: Page) => {
    const team = page.getByTestId('team')
    const field = page.locator('.i-select', { has: team })
    await expect(field.locator('[data-part="tag"]')).toHaveCount(2)
    await expect(field.locator('[data-part="tag-avatar"]')).toHaveCount(2)
    await team.fill('ha.pham')
    await page.keyboard.press('Enter')
    await expect(field.locator('[data-part="tag"]')).toHaveCount(3)
    await expect(field.locator('[data-part="tag-avatar"]')).toHaveCount(3)
    await page.keyboard.press('Escape')
  },
]
