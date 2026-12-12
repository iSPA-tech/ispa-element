import { expect, type Page } from '@playwright/test'

// Real keys and a real pointer: Space and Enter toggle the focused switch, a click toggles it back.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    const small = page.getByRole('switch', { name: 'Weekly summary (small)' })
    await small.focus()
    await expect(small).toHaveAttribute('aria-checked', 'false')
    await page.keyboard.press('Space')
    await expect(small).toHaveAttribute('aria-checked', 'true')
  },
  async (page) => {
    const small = page.getByRole('switch', { name: 'Weekly summary (small)' })
    await page.keyboard.press('Enter')
    await expect(small).toHaveAttribute('aria-checked', 'false')
  },
  async (page) => {
    const regular = page.getByRole('switch', { name: 'Notifications (default)' })
    await regular.click()
    await expect(regular).toHaveAttribute('aria-checked', 'false')
    await expect(page.getByTestId('state')).toContainText('Default: off')
  },
]
