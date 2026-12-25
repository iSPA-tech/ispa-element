import { expect, type Page } from '@playwright/test'

const table = (page: Page) => page.locator('table').first()
const head = (page: Page, name: string) => table(page).getByRole('columnheader', { name })
const first = (page: Page) => table(page).locator('tbody tr').first()

/** Scripted actions for the gate: choose rows, choose all of them, and sort by text and by number from the keyboard. */
export const gateActions = [
  async (page: Page) => {
    await first(page).getByRole('checkbox').check()
    await expect(page.getByTestId('chosen')).toHaveText('1 selected')
    await expect(first(page)).toHaveAttribute('aria-selected', 'true')
    const all = page.getByRole('checkbox', { name: 'Select all' })
    await expect(all).toBeChecked({ indeterminate: true })
    await all.click()
    await expect(page.getByTestId('chosen')).toHaveText('6 selected')
    await all.click()
    await expect(page.getByTestId('chosen')).toHaveText('0 selected')
  },
  async (page: Page) => {
    await head(page, 'Members').getByRole('button').focus()
    await page.keyboard.press('Enter')
    await expect(head(page, 'Members')).toHaveAttribute('aria-sort', 'ascending')
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('log')).toHaveText('column 3 descending')
    await expect(first(page)).toContainText('Giáo xứ 6')
    // The third press gives the order of the page back.
    await page.keyboard.press('Enter')
    await expect(first(page)).toContainText('Giáo xứ 1')
    await head(page, 'Deanery').getByRole('button').click()
    await expect(head(page, 'Members')).toHaveAttribute('aria-sort', 'none')
    await expect(first(page)).toContainText('Kim Long')
  },
]
