import { expect, type Page } from '@playwright/test'

const panel = (page: Page) => page.getByRole('dialog')

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // Opens beside its trigger with the focus on Cancel for a destructive action; Escape closes and returns the focus.
  async (page) => {
    const trigger = page.getByRole('button', { name: 'Delete Featured' })
    await trigger.click()
    await expect(panel(page)).toHaveAccessibleName('Delete the tag “Featured”?')
    await expect(panel(page).getByRole('button', { name: 'Keep' })).toBeFocused()
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
    await expect(trigger).toBeFocused()
    await expect(page.getByTestId('log')).toHaveText('Last answer: Nothing yet')
  },
  // Tab stays inside; Cancel answers "no".
  async (page) => {
    await page.getByRole('button', { name: 'Delete Featured' }).click()
    await page.keyboard.press('Tab')
    await expect(panel(page).getByRole('button', { name: 'Delete', exact: true })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(panel(page).getByRole('button', { name: 'Keep' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(panel(page)).toHaveCount(0)
    await expect(page.getByTestId('log')).toHaveText('Last answer: Kept Featured')
  },
  // Enter on OK confirms.
  async (page) => {
    await page.getByRole('button', { name: 'Delete Liturgy' }).click()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(panel(page)).toHaveCount(0)
    await expect(page.getByTestId('log')).toHaveText('Last answer: Deleted Liturgy')
    await expect(page.getByRole('button', { name: 'Delete Liturgy' })).toHaveCount(0)
  },
  // A promise keeps OK busy, then the panel closes. A click outside closes without an answer.
  async (page) => {
    await page.getByRole('button', { name: 'Rotate secret' }).click()
    const ok = panel(page).getByRole('button', { name: 'OK' })
    await ok.click()
    await expect(ok).toHaveAttribute('aria-busy', 'true')
    await expect(panel(page)).toHaveCount(0)
    await expect(page.getByTestId('log')).toHaveText('Last answer: Secret rotated')
    await page.getByRole('button', { name: 'Rotate secret' }).click()
    await page.getByRole('heading', { name: 'Confirm beside the button' }).click()
    await expect(panel(page)).toHaveCount(0)
  },
  // Disabled: the click goes straight to the button.
  async (page) => {
    await page.getByRole('button', { name: 'Run without asking' }).click()
    await expect(panel(page)).toHaveCount(0)
    await expect(page.getByTestId('log')).toHaveText('Last answer: Ran without asking')
  },
  // In a form: the click asks first; Cancel sends nothing; OK sends the form once.
  async (page) => {
    const trigger = page.getByRole('button', { name: 'Delete the account' })
    await trigger.click()
    await expect(panel(page)).toBeVisible()
    await expect(page.getByTestId('log')).not.toContainText('Submitted')
    await panel(page).getByRole('button', { name: 'Cancel' }).click()
    await expect(page.getByTestId('log')).not.toContainText('Submitted')
    await trigger.click()
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('log')).not.toContainText('Submitted')
    await trigger.click()
    await panel(page).getByRole('button', { name: 'Delete the account' }).click()
    await expect(page.getByTestId('log')).toHaveText('Last answer: Submitted delete')
  },
]
