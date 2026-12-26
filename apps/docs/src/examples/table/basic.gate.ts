import { expect, type Page } from '@playwright/test'

const table = (page: Page) => page.locator('.i-table').first()

/** Scripted actions for the gate: select, page, keep the selection, sort from the keyboard. */
export const gateActions = [
  async (page: Page) => {
    await table(page).locator('[data-part="row"]').first().getByRole('checkbox').check()
    await expect(page.getByTestId('chosen')).toHaveText('1 selected')
    await table(page).getByRole('button', { name: '2', exact: true }).click()
    await expect(page.getByTestId('log')).toHaveText('change page 2 order none')
    await expect(table(page).locator('[data-part="row"]').first()).toContainText('Parish 11')
    await table(page).locator('[data-part="row"]').nth(1).getByRole('checkbox').check()
    await expect(page.getByTestId('chosen')).toHaveText('2 selected')
  },
  async (page: Page) => {
    const header = table(page).getByRole('columnheader', { name: 'Members' })
    await header.getByRole('button').focus()
    await page.keyboard.press('Enter')
    await expect(header).toHaveAttribute('aria-sort', 'ascending')
    await expect(page.getByTestId('log')).toContainText('order ascend')
  },
]
