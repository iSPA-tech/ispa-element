// What the product review before the public launch found, one test or more per finding.
import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { choose, count, delayNext, loaded, setMode, test, toast } from './helpers'

const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name })

test.describe('another view of the loans', () => {
  test('keeps its columns and its rows together while the next view loads', async ({ page }) => {
    await page.goto('/loans')
    await loaded(page)
    const table = page.getByRole('region', { name: 'Loan list' }).getByRole('table')
    const first = await table.getByRole('row').nth(1).innerText()
    await delayNext(page, 'loans', 1500)
    await page.getByRole('radio', { name: 'Returned' }).click()
    await expect(page.getByTestId('count')).toHaveText('Loading loans')
    // The old rows stay whole, under their own headings. (`helpers` fails the test on a console error.)
    expect(await table.getByRole('row').nth(1).innerText()).toBe(first)
    await expect(table.getByRole('columnheader', { name: 'Returned' })).toHaveCount(0)
    await loaded(page)
    await expect(table.getByRole('columnheader', { name: 'Returned' })).toBeVisible()
  })

  test('that does not load leaves no rows of the view before under its name', async ({ page }) => {
    await page.goto('/loans')
    await loaded(page)
    await setMode(page, 'fail-read')
    await page.getByRole('radio', { name: 'Returned' }).click()
    await expect(page.getByText('The loans did not load.')).toBeVisible()
    await expect(page.getByRole('table')).toHaveCount(0)
    await setMode(page, 'normal')
    await page.getByRole('button', { name: 'Retry' }).click()
    await expect(page.getByRole('columnheader', { name: 'Returned' })).toBeVisible()
  })
})

test.describe('a message with an action', () => {
  for (const touch of [false, true]) {
    test.describe(touch ? 'on a phone' : 'on a desktop', () => {
      if (touch) test.use(PHONE)
      test('leaves by itself', async ({ page }) => {
        await page.goto('/readers')
        await loaded(page)
        const press = async (name: string) => (touch ? page.getByRole('button', { name }).tap() : page.getByRole('button', { name }).click())
        await press('Add reader')
        await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Nela Invented')
        await page.getByRole('textbox', { name: 'Email' }).fill('nela@example.org')
        await press('Save reader')
        await expect(toast(page, 'Added Nela Invented')).toBeVisible()
        await page.clock.runFor(11_000)
        await expect(toast(page, 'Added Nela Invented')).toHaveCount(0)
      })
    })
  }

  test('waits while the pointer is on it, and while the focus is in it', async ({ page }) => {
    await page.goto('/loans')
    await loaded(page)
    await page.getByRole('button', { name: /^Return Comentarios/ }).click()
    await page.getByRole('button', { name: 'Return book' }).click()
    const said = toast(page, 'is back')
    await said.hover()
    await page.clock.runFor(20_000)
    await expect(said).toBeVisible()
    await page.getByRole('region', { name: 'Messages' }).getByRole('button').focus()
    await page.mouse.move(400, 10)
    await page.clock.runFor(20_000)
    await expect(said).toBeVisible()
    await page.getByRole('textbox', { name: 'Search loans' }).focus()
    await page.clock.runFor(5_000)
    await expect(said).toHaveCount(0)
  })

  test('does not follow to another screen', async ({ page }) => {
    await page.goto('/loans')
    await loaded(page)
    await page.getByRole('button', { name: /^Return Comentarios/ }).click()
    await page.getByRole('button', { name: 'Return book' }).click()
    await expect(toast(page, 'is back')).toBeVisible()
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Books' }).click()
    await expect(heading(page, 'Books')).toBeVisible()
    await expect(toast(page, 'is back')).toHaveCount(0)
  })

  test('about an error is gone after the next action that works, and is not said twice in a dialog', async ({ page }) => {
    await page.goto('/readers/r1')
    await setMode(page, 'fail-write')
    await page.getByRole('button', { name: /^Return Don Quijote/ }).click()
    await page.getByRole('button', { name: 'Return book' }).click()
    const error = toast(page, 'The server could not save. Try again.')
    await expect(error).toBeVisible()
    // An error does not leave by itself.
    await page.clock.runFor(20_000)
    await expect(error).toBeVisible()
    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    await page.getByRole('button', { name: 'Save reader' }).click()
    await expect(error).toHaveCount(0)
    // The hidden live region may still hold the words of the message before, so look at the alert that is seen.
    await expect(page.locator('dialog[open] [data-part=message]')).toHaveText('The server could not save. Try again.')
    await page.getByRole('button', { name: 'Cancel', exact: true }).click()
    await setMode(page, 'normal')
    await page.getByRole('button', { name: /^Return Don Quijote/ }).click()
    await page.getByRole('button', { name: 'Return book' }).click()
    await expect(toast(page, '“Don Quijote de la Mancha” is back')).toBeVisible()
    await expect(error).toHaveCount(0)
  })
})

test.describe('the page of a book', () => {
  test('is where its title leads, from every list', async ({ page }) => {
    for (const path of ['/', '/loans', '/loans?view=returned&q=quijote', '/books?q=quijote', '/readers/r1', '/lend?reader=r1']) {
      await page.goto(path)
      await page.getByRole('main').getByRole('link', { name: 'Don Quijote de la Mancha', exact: true }).first().click()
      await expect(page).toHaveURL('/books/b1')
      await expect(heading(page, 'Don Quijote de la Mancha')).toBeVisible()
      await expect(page).toHaveTitle('Don Quijote de la Mancha · Library Desk')
    }
  })

  test('shows the details, who has it and who had it, and takes it back', async ({ page }) => {
    await page.goto('/books/b1')
    const main = page.getByRole('main')
    for (const text of ['Miguel de Cervantes', 'Fiction', '1605', '9781004000000', '3 of 4']) await expect(main.getByText(text, { exact: true })).toBeVisible()
    const now = page.getByRole('region', { name: 'Who has it now' })
    const past = page.getByRole('region', { name: 'Past loans' })
    await expect(now.getByRole('link', { name: 'Ada Brennholt' })).toHaveAttribute('href', '/readers/r1')
    await expect(now.getByText('10 days late').filter({ visible: true })).toBeVisible()
    const before = await past.getByRole('row').count()
    expect(before).toBeGreaterThan(1)
    await now.getByRole('button', { name: /^Return Don Quijote/ }).click()
    await page.getByRole('button', { name: 'Return book' }).click()
    await expect(now.getByText('Every copy is on the shelf')).toBeVisible()
    await expect(past.getByRole('row')).toHaveCount(before + 1)
    await expect(past.getByRole('row').nth(1)).toContainText('29 Dec 2026')
    await expect(past.getByRole('row').nth(1)).toContainText('10 days late')
  })

  test('lends the book', async ({ page }) => {
    await page.goto('/books/b19')
    await page.getByRole('button', { name: 'Lend this book' }).click()
    await expect(page).toHaveURL('/lend?book=b19')
    await choose(page, 'Reader', 'belmo', /Yara Belmonte/)
    await expect(page.getByTestId('summary')).toHaveText('Yara Belmonte takes “Frankenstein” until 12 Jan 2027.')
  })

  test('says when no copy is there, and when one should come back', async ({ page }) => {
    await page.goto('/books/b11')
    await expect(page.getByText('No copy is on the shelf. The next one is due on 10 Jan 2027.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Lend this book' })).toBeDisabled()
    await page.goto('/books/b23')
    await expect(page.getByText('The library has no copy of this book.')).toBeVisible()
  })

  test('edits the book, and deletes one that is free', async ({ page }) => {
    await page.goto('/books/b24')
    const edit = page.getByRole('button', { name: 'Edit', exact: true })
    await edit.click()
    await page.getByRole('textbox', { name: 'Title' }).fill('Elements of Drawing')
    await page.getByRole('button', { name: 'Save book' }).click()
    await expect(heading(page, 'Elements of Drawing')).toBeVisible()
    await expect(edit).toBeFocused()
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
    await expect(page).toHaveURL('/books')
    await expect(toast(page, 'Book deleted')).toBeVisible()
    await page.goto('/books/b24')
    await expect(heading(page, 'Book not found')).toBeVisible()
    // The loans keep an entry, which leads nowhere.
    await page.goto('/loans?view=returned&q=removed')
    await loaded(page)
    await expect(page.getByText('Removed book').first()).toBeVisible()
    await expect(page.getByRole('link', { name: 'Removed book' })).toHaveCount(0)
  })

  test('can be tried again when it does not load', async ({ page }) => {
    await page.goto('/books/b1?simulate=fail-read')
    await expect(page.getByText('The book did not load.')).toBeVisible()
    await setMode(page, 'normal')
    await page.getByRole('button', { name: 'Retry' }).click()
    await expect(heading(page, 'Don Quijote de la Mancha')).toBeVisible()
  })
})

test.describe('on a phone', () => {
  test.use(PHONE)

  test('a loan leads to its reader and its book and says what decides', async ({ page }) => {
    await page.goto('/loans?view=overdue')
    await loaded(page)
    const row = page.getByRole('row').filter({ hasText: 'Comentarios reales' })
    await expect(row.getByRole('cell', { name: 'Borrowed 29 Nov 2026' })).toBeVisible()
    await expect(row.getByText('16 days late').filter({ visible: true })).toBeVisible()
    await expect(row.getByText('Too late to renew').filter({ visible: true })).toBeVisible()
    await row.getByRole('link', { name: 'Comentarios reales de los incas' }).tap()
    await expect(heading(page, 'Comentarios reales de los incas')).toBeVisible()
    await page.getByRole('link', { name: 'Ren Takahara-Voss' }).first().tap()
    await expect(heading(page, 'Ren Takahara-Voss')).toBeVisible()
    await expect(page.getByRole('link', { name: 'ren.takahara.voss@example.org' })).toBeVisible()
    await page.goBack()
    await page.goBack()
    await row.getByRole('link', { name: 'Ren Takahara-Voss' }).filter({ visible: true }).tap()
    await expect(heading(page, 'Ren Takahara-Voss')).toBeVisible()
  })

  test('a book shows its category and ISBN, and how many copies are on the shelf', async ({ page }) => {
    await page.goto('/books?q=quijote')
    await loaded(page)
    await expect(page.getByRole('cell', { name: 'ISBN 9781004000000' })).toBeVisible()
    await expect(page.getByRole('cell', { name: /^On the shelf 3 of 4/ })).toBeVisible()
  })

  test('a returned loan shows its three dates', async ({ page }) => {
    await page.goto('/loans?view=returned')
    await loaded(page)
    const row = page.getByRole('row').nth(1)
    await expect(row.getByRole('cell', { name: /^Borrowed \d+ \w+ 2026$/ })).toBeVisible()
    await expect(row.getByRole('cell', { name: /^Returned \d+ \w+ 2026/ })).toBeVisible()
  })
})

for (const width of [1440, 390]) {
  test(`the first screen says what this is, without scrolling, and where it comes from (${width})`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
    await page.goto('/')
    await expect(page.getByText('The lending desk of a small library. This is a demonstration with invented data.')).toBeInViewport()
    const from = (name: string) => page.getByRole('link', { name }).filter({ visible: true })
    await expect(from('Source on GitHub')).toHaveAttribute('href', 'https://github.com/iSPA-tech/ispa-element/tree/main/examples/library-management')
    await expect(from('Built with iSPA Element')).toHaveAttribute('href', 'https://element.ispa.tech/')
    await expect(page.getByRole('button', { name: 'Reset demo data' }).filter({ visible: true })).toHaveCount(1)
  })
}

test('the page is described, and search engines are asked to leave it out', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Library Desk · a demonstration of iSPA Element for Vue')
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /lending desk of a small library/)
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex, nofollow')
})

test.describe('dates on the lending desk', () => {
  const due = (page: Page) => page.locator('#lend_due')
  test.beforeEach(async ({ page }) => {
    await page.goto('/lend?reader=r1&book=b5')
    await expect(page.getByTestId('summary')).toContainText('until 12 Jan 2027')
  })

  test('look like everywhere else, and numbers are read as day, month, year', async ({ page }) => {
    await expect(due(page)).toHaveValue('12 Jan 2027')
    await due(page).fill('20/02/2027')
    await page.keyboard.press('Tab')
    await expect(due(page)).toHaveValue('20 Feb 2027')
    await expect(page.getByTestId('summary')).toContainText('until 20 Feb 2027')
    await due(page).fill('21.2.2027')
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('summary')).toContainText('until 21 Feb 2027')
  })

  for (const [typed, message] of [['01/12/2026', 'This date is outside the limits'], ['31/02/2027', 'This is not a date. Write it like 29 Dec 2026']] as const) {
    test(`${typed} is refused with a reason, and no sentence names the date before it`, async ({ page }) => {
      await due(page).fill(typed)
      await page.keyboard.press('Tab')
      await expect(page.getByText(message)).toBeVisible()
      await expect(page.getByText('30 Dec 2026 or later. Usually 14 days.')).toBeVisible()
      await expect(page.getByTestId('summary')).toHaveText('Correct the date first.')
      await due(page).fill('13 Jan 2027')
      await page.keyboard.press('Tab')
      await expect(page.getByTestId('summary')).toContainText('until 13 Jan 2027')
    })
  }
})

test('an empty library says on the lending desk what to do first', async ({ page }) => {
  await page.goto('/lend')
  await page.getByRole('button', { name: 'Empty the library' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Empty' }).click()
  await expect(page.getByText('There are no books to lend yet.')).toBeVisible()
  await page.getByRole('button', { name: 'Go to Books' }).click()
  await expect(page.getByText('No books yet')).toBeVisible()
})

test('a reader with the most books has the reason beside the disabled button', async ({ page }) => {
  await page.goto('/readers?q=kofi')
  await expect(count(page)).toHaveText('1 reader')
  await expect(page.getByText('Limit reached').filter({ visible: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Lend to Kofi Amberlane' }).filter({ visible: true })).toBeDisabled()
})
