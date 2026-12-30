// What a visitor of the showcase does: Back while a question is open, a link to the lending desk, the demo notice.
import { expect, type Page } from '@playwright/test'
import { loaded, setMode, test, toast } from './helpers'

const nav = (page: Page, name: string) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click()
const question = (page: Page) => page.getByRole('alertdialog')

test('Back closes the question about deleting a book', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'Books')
  await loaded(page)
  await page.getByRole('button', { name: 'Delete Bramble Learns to Whistle' }).click()
  await expect(question(page)).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
  await expect(question(page)).toHaveCount(0)
})

test('Back to another page of the list closes the question about deleting', async ({ page }) => {
  await page.goto('/books')
  await loaded(page)
  await page.getByRole('button', { name: '2', exact: true }).click()
  await page.getByRole('button', { name: /^Delete / }).first().click()
  await expect(question(page)).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/\/books$/)
  await expect(question(page)).toHaveCount(0)
})

test('Back closes the question about blocking a reader', async ({ page }) => {
  await page.goto('/readers')
  await loaded(page)
  await page.getByRole('link', { name: 'Ada Brennholt' }).click()
  await page.getByRole('button', { name: 'Block account' }).click()
  await expect(question(page)).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1, name: 'Readers' })).toBeVisible()
  await expect(question(page)).toHaveCount(0)
})

test.describe('a link to the lending desk', () => {
  // The box around the input shows the chosen name; the input itself holds only what is typed.
  const reader = (page: Page) => page.getByRole('combobox', { name: 'Reader' }).locator('xpath=..')
  const book = (page: Page) => page.getByRole('combobox', { name: 'Book' }).locator('xpath=..')

  test('never shows an internal id, and says that it is loading', async ({ page }) => {
    await page.goto('/lend?reader=r1&book=b5&simulate=slow')
    await expect(page.getByTestId('summary')).toContainText('Loading the reader and the book')
    await expect(reader(page)).not.toContainText('r1')
    await expect(book(page)).not.toContainText('b5')
    await expect(page.getByTestId('summary')).toContainText('Ada Brennholt takes')
    await expect(reader(page)).toContainText('Ada Brennholt')
  })

  test('that does not load can be tried again', async ({ page }) => {
    await page.goto('/lend?reader=r1&book=b5&simulate=fail-read')
    await expect(page.getByTestId('summary')).toContainText('could not be loaded')
    await expect(reader(page)).not.toContainText('r1')
    await expect(book(page)).not.toContainText('b5')
    await setMode(page, 'normal')
    await page.getByRole('button', { name: 'Retry' }).first().click()
    await expect(page.getByTestId('summary')).toContainText('Ada Brennholt takes')
    await expect(book(page)).toContainText('Night Trains to Nowhere in Particular')
    await expect(page.getByRole('button', { name: 'Retry' })).toHaveCount(0)
  })
})

test('every screen says that this is a demonstration', async ({ page }) => {
  for (const path of ['/', '/books', '/nowhere']) {
    await page.goto(path)
    await expect(page.getByRole('contentinfo')).toContainText('Demonstration with invented data. Nothing leaves this browser.')
  }
})

test('on a phone the demo data is reset from the foot of the page, after a question', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/books')
  await loaded(page)
  await page.getByRole('contentinfo').getByRole('button', { name: 'Reset demo data' }).click()
  await question(page).getByRole('button', { name: 'Reset data' }).click()
  await expect(toast(page, 'Demo data reset')).toBeVisible()
})
