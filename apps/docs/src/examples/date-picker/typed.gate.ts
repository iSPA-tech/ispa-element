import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: text that is no date is not sent, in a form and without one. */
export const gateActions = [
  async (page: Page) => {
    const due = page.getByRole('combobox', { name: 'Due' })
    await due.fill('31 Feb 2026')
    await page.getByRole('button', { name: 'Send' }).click()
    await expect(page.getByTestId('answer')).toHaveText(/^Not sent: Use the format/)
    await expect(due).toBeFocused()
    await expect(due).toHaveValue('31 Feb 2026')
    await due.fill('28 feb 2026')
    await page.getByRole('button', { name: 'Send' }).click()
    await expect(page.getByTestId('answer')).toHaveText('Sent: 2026-02-28')
  },
  async (page: Page) => {
    const start = page.getByRole('combobox', { name: 'Start' })
    const save = page.getByRole('button', { name: 'Save the start' })
    await start.fill('soon')
    await start.press('Tab')
    await expect(save).toBeDisabled()
    await expect(page.getByTestId('start-value')).toHaveText('Start: 2026-02-01')
    await start.focus()
    await start.press('Escape')
    await expect(start).toHaveValue('01/02/2026')
    await expect(save).toBeEnabled()
  },
]
