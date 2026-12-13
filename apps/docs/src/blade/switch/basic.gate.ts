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
  // A click on the state text toggles the switch, and the text follows the state.
  async (page) => {
    const alerts = page.getByRole('switch', { name: /Email alerts/ })
    await page.getByText('Off', { exact: true }).click()
    await expect(alerts).toHaveAttribute('aria-checked', 'true')
    await expect(page.getByText('On', { exact: true })).toBeVisible()
  },
]
