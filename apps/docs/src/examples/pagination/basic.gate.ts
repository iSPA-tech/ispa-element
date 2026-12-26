import { expect, type Page } from '@playwright/test'
import { reviewed } from '../gate-review.ts'
import { gateActions as unported } from './basic.unported.ts'

const nav = (page: Page) => page.getByRole('navigation', { name: 'Pagination' }).first()

const reviewedActions: Array<(page: Page) => Promise<void>> = [
  // A page button changes the page and reports change(page, size); the current page is marked.
  async (page) => {
    await nav(page).getByRole('button', { name: '3', exact: true }).click()
    await expect(page.getByTestId('log')).toHaveText('change 3 10')
    await expect(nav(page).getByRole('button', { name: '3', exact: true })).toHaveAttribute('aria-current', 'page')
  },
  // The jump button moves five pages; the ends keep the first and last page.
  async (page) => {
    await nav(page).getByRole('button', { name: 'Next 5 Pages' }).click()
    await expect(page.getByTestId('log')).toHaveText('change 8 10')
    await expect(nav(page).getByRole('button', { name: '50', exact: true })).toBeVisible()
  },
  // The size changer keeps the first item on screen: page 8 of 10 starts at item 71, which is on page 4 of 20.
  async (page) => {
    await nav(page).getByRole('combobox').click()
    await page.getByRole('option', { name: '20 / page' }).click()
    await expect(page.getByTestId('log')).toHaveText('change 4 20')
  },
]

export const gateActions = reviewed ? reviewedActions : unported
