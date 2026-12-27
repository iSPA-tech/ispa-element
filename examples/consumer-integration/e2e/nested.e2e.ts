import { expect, test } from '@playwright/test'
import { dialog, fieldMessage, sent, watchErrors } from './helpers'

let noErrors: () => void
test.beforeEach(async ({ page }) => {
  noErrors = watchErrors(page)
  await page.goto('/?case=nested')
  await page.getByRole('button', { name: 'Edit book' }).click()
  await dialog(page, 'Book').getByLabel('Title').fill('Changed title')
  await dialog(page, 'Book').getByRole('button', { name: 'New shelf' }).press('Enter')
  await expect(dialog(page, 'Shelf')).toBeVisible()
})
test.afterEach(() => noErrors())

test('the front dialog sends its own form only, and the one behind takes its result and keeps what was typed', async ({ page }) => {
  const shelf = dialog(page, 'Shelf')
  await shelf.getByRole('button', { name: 'Save shelf' }).click()
  await expect(fieldMessage(shelf, 'Please enter Width')).toBeVisible()
  await shelf.getByLabel('Name').fill('Shelf B')
  await shelf.getByLabel('Width').fill('0')
  await shelf.getByLabel('Width').press('Enter')
  await expect(shelf).toBeHidden()
  expect(await sent(page, 'save-shelf')).toEqual([{ name: 'Shelf B', width: 0 }])
  expect(await sent(page, 'save-book')).toEqual([])
  const book = dialog(page, 'Book')
  await expect(book.getByLabel('Title')).toHaveValue('Changed title')
  await book.getByRole('button', { name: 'Save book' }).click()
  await expect(book).toBeHidden()
  expect(await sent(page, 'save-book')).toEqual([{ title: 'Changed title', shelfId: 2 }])
})

test('Escape closes one layer at a time: the question, the front dialog, then the one behind', async ({ page }) => {
  await dialog(page, 'Shelf').getByRole('button', { name: 'Clear' }).press('Enter')
  const question = page.getByText('Clear both fields?')
  await expect(question).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(question).toBeHidden()
  await expect(dialog(page, 'Shelf')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog(page, 'Shelf')).toBeHidden()
  await expect(dialog(page, 'Book')).toBeVisible()
  await expect(dialog(page, 'Book').getByRole('button', { name: 'New shelf' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog(page, 'Book')).toBeHidden()
  await expect(page.getByRole('button', { name: 'Edit book' })).toBeFocused()
})
