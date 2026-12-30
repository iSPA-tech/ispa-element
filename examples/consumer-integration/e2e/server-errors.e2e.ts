import { expect, test } from '@playwright/test'
import { answer, dialog, sent, watchErrors } from './helpers'

let noErrors: () => void
test.beforeEach(async ({ page }) => {
  noErrors = watchErrors(page)
  await page.goto('/?case=server-errors')
  await page.getByRole('button', { name: 'Edit book' }).click()
})
test.afterEach(() => noErrors())

test('the messages stand at their fields, go with an edit and do not hold up the next save', async ({ page }) => {
  const book = dialog(page, 'Book')
  await book.getByRole('button', { name: 'Save' }).click()
  await expect(book.getByLabel('Title')).toBeFocused()
  await expect(book.getByLabel('Title')).toHaveAccessibleDescription(/Taken\s*Choose another title/)
  await expect(book.getByLabel('Copy 2')).toHaveAccessibleDescription('Code A is in use')
  await expect(book.getByLabel('Copy 1')).not.toHaveAttribute('aria-invalid')
  await expect(book.getByRole('status')).toHaveText('The budget is spent')
  await book.getByLabel('Title').fill('Dune Messiah')
  await expect(book.getByLabel('Title')).not.toHaveAttribute('aria-invalid')
  await expect(book.getByLabel('Copy 2')).toHaveAttribute('aria-invalid', 'true')
  await book.getByLabel('Title').press('Enter')
  await expect(book).toBeHidden()
  expect(await sent(page, 'save')).toEqual(['Dune', 'Dune Messiah'].map((title) => ({ title, copies: [{ code: 'A' }, { code: 'A' }] })))
})

test('a late answer is shown at the row that was sent, and not at a field that was edited', async ({ page }) => {
  await answer(page, 'save', { delay: 500 })
  const book = dialog(page, 'Book')
  await book.getByRole('button', { name: 'Save' }).click()
  await book.getByRole('button', { name: 'Remove first copy' }).click()
  await book.getByLabel('Title').fill('Dune 2')
  await expect(book.getByRole('status')).toHaveText('The budget is spent, late: title')
  await expect(book.getByLabel('Copy 2')).toHaveAccessibleDescription('Code A is in use')
  await expect(book.getByLabel('Title')).toBeFocused()
  await expect(book.getByLabel('Title')).not.toHaveAttribute('aria-invalid')
})
