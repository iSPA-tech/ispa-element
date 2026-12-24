import { expect, type Page } from '@playwright/test'

const panel = (page: Page) => page.getByRole('dialog')

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // Hover opens after a short delay, beside the trigger, and leaving closes it.
  async (page) => {
    const trigger = page.getByRole('button', { name: 'Hover' })
    await trigger.hover()
    await expect(panel(page)).toHaveAccessibleName('Columns')
    // The panel may still grow to its size.
    await expect(async () => {
      const [t, p] = [(await trigger.boundingBox())!, (await panel(page).boundingBox())!]
      expect(Math.abs(p.x - t.x) + Math.abs(p.y - t.y - t.height - 8)).toBeLessThan(0.1)
    }).toPass({ timeout: 2000 })
    await page.mouse.move(0, 0)
    await expect(panel(page)).toHaveCount(0)
  },
  // Click toggles; a button inside closes it; Escape returns the focus; a press outside closes it.
  async (page) => {
    const trigger = page.getByRole('button', { name: 'Click' })
    await trigger.click()
    await expect(page.getByTestId('state')).toHaveText('open')
    await panel(page).getByRole('button', { name: 'Close' }).click()
    await expect(page.getByTestId('state')).toHaveText('closed')
    await trigger.click()
    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
    await expect(trigger).toBeFocused()
    await trigger.click()
    await page.mouse.click(5, 5)
    await expect(panel(page)).toHaveCount(0)
  },
  // Focus opens the focus popover, also when a press gives the focus; Escape closes it and the focus stays.
  async (page) => {
    const field = page.getByRole('textbox', { name: 'Focus me' })
    await field.click()
    await expect(panel(page)).toContainText('Shown while the field has the focus.')
    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
    await expect(field).toBeFocused()
    await page.getByRole('button', { name: 'Click' }).focus()
    await field.focus()
    await expect(panel(page)).toHaveCount(1)
    await field.blur()
    await expect(panel(page)).toHaveCount(0)
  },
]
