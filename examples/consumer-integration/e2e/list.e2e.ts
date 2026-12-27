import { expect, test, type Page } from '@playwright/test'
import { answer, choose, sent, settle, watchErrors } from './helpers'

let noErrors: () => void
test.beforeEach(async ({ page }) => {
  noErrors = watchErrors(page)
  await page.goto('/?case=list')
  await expect(row(page, 'Pear 1')).toBeVisible()
})
test.afterEach(() => noErrors())

const row = (page: Page, name: string) => page.getByRole('cell', { name, exact: true })
const goTo = (page: Page, number: string) => page.getByRole('button', { name: number, exact: true }).click()
const tick = (page: Page, name: string) => page.getByRole('row', { name: new RegExp(`${name}\\b`) }).getByRole('checkbox').click()

test.describe('filters and pages', () => {
  test('a filter whose value is 0 is sent as the number 0, and starts at page 1', async ({ page }) => {
    await goTo(page, '3')
    await expect(row(page, 'Pear 11')).toBeVisible()
    await page.getByLabel('Name').fill('pear')
    await choose(page, page.getByRole('combobox', { name: 'State' }), 'Draft')
    await page.getByRole('button', { name: 'Filter' }).click()
    await expect(row(page, 'Pear 19')).toBeVisible()
    await expect(page.locator('tbody').getByRole('checkbox')).toHaveCount(4)
    expect(await sent(page, 'list')).toEqual([{ q: '', page: 1 }, { q: '', page: 3 }, { q: 'pear', stateId: 0, page: 1 }])
  })

  test('a slow answer of the page before does not replace the rows of the page asked for last', async ({ page }) => {
    await answer(page, 'list', { delay: 700 }, { delay: 20 })
    await goTo(page, '2')
    await page.waitForFunction(() => (window as any).fake.calls.length === 2)
    // The table is covered while it loads, so the filter is what a person can still use.
    await page.getByLabel('Name').fill('plum 2')
    await page.getByLabel('Name').press('Enter')
    await expect(row(page, 'Plum 20')).toBeVisible()
    await page.waitForTimeout(900)
    await expect(row(page, 'Plum 20')).toBeVisible()
    await expect(row(page, 'Plum 6')).toHaveCount(0)
    expect(await sent(page, 'list')).toHaveLength(3)
  })
})

test('rows chosen on two pages are deleted with one request, and the choice is empty afterwards', async ({ page }) => {
  await tick(page, 'Plum 2')
  await goTo(page, '2')
  await tick(page, 'Pear 7')
  await tick(page, 'Plum 8')
  await expect(page.getByTestId('chosen')).toHaveText('3 chosen')
  await goTo(page, '1')
  await expect(page.getByRole('row', { name: /Plum 2\b/ }).getByRole('checkbox')).toBeChecked()
  await page.getByRole('button', { name: 'Delete chosen' }).click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.getByTestId('chosen')).toHaveText('0 chosen')
  await expect(row(page, 'Plum 2')).toHaveCount(0)
  expect(await sent(page, 'delete')).toEqual([{ ids: [2, 7, 8] }])
})

test('deleting a row: the focus starts on Cancel, a refusal keeps the question open, and a second OK deletes it', async ({ page }) => {
  await answer(page, 'delete', { delay: 100, fail: 'No' })
  await page.getByRole('button', { name: 'Remove Pear 3' }).press('Enter')
  await expect(page.getByText('Delete Pear 3?')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused()
  const ok = page.getByRole('button', { name: 'Delete', exact: true })
  await ok.dblclick()
  await settle(page)
  expect(await sent(page, 'delete')).toEqual([{ ids: [3] }])
  await expect(page.getByText('Delete Pear 3?')).toBeVisible()
  await expect(row(page, 'Pear 3')).toBeVisible()
  await ok.click()
  await expect(row(page, 'Pear 3')).toHaveCount(0)
  await expect(page.getByText('Delete Pear 3?')).toBeHidden()
  expect(await sent(page, 'delete')).toEqual([{ ids: [3] }, { ids: [3] }])
})
