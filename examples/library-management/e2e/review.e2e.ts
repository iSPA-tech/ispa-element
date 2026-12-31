// One test per finding of the independent review that shows on a screen.
import { expect, type Page } from '@playwright/test'
import { calls, choose, delayNext, loaded, test, toast } from './helpers'

const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('library-desk')!))
const lentTo = async (page: Page, reader: string) => (await stored(page)).loans.filter((l: any) => l.readerId === reader && !l.returned)
const confirmLoan = (page: Page) => page.getByRole('button', { name: 'Confirm loan' })
const menu = (page: Page, name: string) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name })

async function desk(page: Page, query = 'reader=r7&book=b19') {
  await page.goto(`/lend?${query}`)
  await expect(page.getByTestId('summary')).toContainText('takes')
}

test('M1: a typed date is read, and it is the date that is saved', async ({ page }) => {
  await desk(page)
  await page.locator('#lend_due').fill('20 Feb 2027')
  await page.keyboard.press('Tab')
  await confirmLoan(page).click()
  await expect(toast(page, /^Lent/)).toBeVisible()
  expect((await lentTo(page, 'r7'))[0].due).toBe('2027-02-20')
})

test('M1: a typed date is saved also when the button is pressed straight from the field', async ({ page }) => {
  await desk(page)
  await page.locator('#lend_due').fill('20 Feb 2027')
  await confirmLoan(page).click()
  await expect(toast(page, /^Lent/)).toBeVisible()
  expect((await lentTo(page, 'r7'))[0].due).toBe('2027-02-20')
})

test('M1: Enter in the date field takes the typed date and sends nothing yet', async ({ page }) => {
  await desk(page)
  await page.locator('#lend_due').fill('21 Feb 2027')
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('summary')).toContainText('until 21 Feb 2027')
  expect(await calls(page, 'lend')).toBe(0)
})

for (const field of ['due', 'borrowed']) {
  test(`M1: a ${field} date that cannot be read stops the loan`, async ({ page }) => {
    await desk(page)
    await page.locator(`#lend_${field}`).fill('31 Feb 2027')
    // Straight to the button, without leaving the field first. The message under the field can move the button away from under
    // that first press; nothing is saved either way, and the next press goes to the field.
    await confirmLoan(page).click()
    await expect(page.getByText('This is not a date. Write it like 29 Dec 2026')).toBeVisible()
    await confirmLoan(page).click()
    await expect(page.locator(`#lend_${field}`)).toBeFocused()
    await expect(page.locator(`#lend_${field}`)).toHaveAttribute('aria-invalid', 'true')
    expect(await calls(page, 'lend')).toBe(0)
  })
}

test('M3: an emptied library shows the book that is added to it', async ({ page }) => {
  await page.goto('/books')
  await loaded(page)
  await page.getByRole('button', { name: 'Empty the library' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Empty' }).click()
  await expect(page.getByText('No books yet')).toBeVisible()
  await page.getByRole('button', { name: 'Add book' }).click()
  await page.getByRole('textbox', { name: 'Title' }).fill('Only Book')
  await page.getByRole('textbox', { name: 'Author' }).fill('Nobody')
  await page.getByRole('textbox', { name: 'ISBN' }).fill('9789999999999')
  await page.getByRole('combobox', { name: 'Category' }).last().click()
  await page.getByRole('option', { name: 'Arts' }).click()
  await page.getByRole('spinbutton', { name: 'Year' }).fill('2024')
  await page.getByRole('button', { name: 'Save book' }).click()
  await expect(page.getByTestId('count')).toHaveText('1 book')
})

test('S1: after midnight the lists and the desk use the new day', async ({ page }) => {
  await page.clock.setSystemTime(new Date(2026, 11, 29, 23, 59))
  await desk(page)
  await expect(page.locator('#lend_borrowed')).toHaveValue('29 Dec 2026')
  await page.clock.fastForward('02:00')
  await expect(page.locator('#lend_borrowed')).toHaveValue('30 Dec 2026')
  await expect(page.locator('#lend_due')).toHaveValue('13 Jan 2027')
})

test('S1: after midnight a loan due today is late, without a reload', async ({ page }) => {
  await page.clock.setSystemTime(new Date(2026, 11, 29, 23, 59))
  await page.goto('/')
  await expect(page.getByRole('table').getByText('Due today', { exact: true }).filter({ visible: true })).toHaveCount(2)
  await page.clock.fastForward('02:00')
  await expect(page.getByRole('table').getByText('Due today', { exact: true }).filter({ visible: true })).toHaveCount(0)
})

test('S2: two tabs cannot lend the same last copy', async ({ page, context }) => {
  await desk(page, 'reader=r7&book=b24')
  const second = await context.newPage()
  await second.clock.install({ time: new Date(2026, 11, 29, 10) })
  await desk(second, 'reader=r14&book=b24')
  await confirmLoan(page).click()
  await expect(toast(page, /^Lent/)).toBeVisible()
  await confirmLoan(second).click()
  await expect(second.getByText('No copy of “The Elements of Drawing” is on the shelf').first()).toBeVisible()
  expect((await stored(page)).loans.filter((l: any) => l.bookId === 'b24' && !l.returned)).toHaveLength(1)
})

test('S3: on a slow server one loan is renewed once', async ({ page }) => {
  await page.goto('/loans?q=yara')
  await loaded(page)
  const renew = async () => {
    await page.getByRole('button', { name: /^Renew Đại Việt/ }).click()
    await page.getByRole('button', { name: 'Renew', exact: true }).click()
  }
  await delayNext(page, 'loans', 3000)
  await renew()
  await expect(toast(page, 'Renewed until')).toBeVisible()
  // The row still shows the old date: ask again.
  await renew()
  await expect(toast(page, 'This loan was already renewed')).toBeVisible()
  expect((await stored(page)).loans.find((l: any) => l.id === 'l15').renewals).toBe(1)
})

test('S4: a loan that would be late at once is refused', async ({ page }) => {
  await desk(page)
  await page.locator('#lend_borrowed').fill('1 Dec 2026')
  await page.keyboard.press('Tab')
  await page.locator('#lend_due').fill('10 Dec 2026')
  await page.keyboard.press('Tab')
  await confirmLoan(page).click()
  await expect(page.locator('#lend_due')).toHaveAttribute('aria-invalid', 'true')
  expect(await calls(page, 'lend')).toBe(0)
})

test('S6: the page works when storage is blocked', async ({ page }) => {
  // Only the app's key: vue-router reads the storage itself in the development build.
  await page.addInitScript(() => {
    for (const method of ['getItem', 'setItem'] as const) {
      const real = Storage.prototype[method] as (...args: string[]) => any
      ;(Storage.prototype as any)[method] = function (this: Storage, ...args: string[]) {
        if (args[0] === 'library-desk') throw new DOMException('blocked', 'SecurityError')
        return real.apply(this, args)
      }
    }
  })
  await page.goto('/books')
  await loaded(page)
  await expect(page.getByText('Changes are not kept')).toBeVisible()
})

test('S7: a book that is being saved cannot be left as discarded', async ({ page }) => {
  await page.goto('/')
  await menu(page, 'Books').click()
  await loaded(page)
  await page.getByRole('button', { name: 'Edit On the Origin of Species' }).click()
  await page.getByRole('textbox', { name: 'Title' }).fill('Slower Maps')
  await delayNext(page, 'saveBook', 1500)
  await page.getByRole('button', { name: 'Save book' }).click()
  await page.goBack()
  await expect(toast(page, 'Book saved')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Discard' })).toHaveCount(0)
  await expect(page).toHaveURL('/books')
})

test('S8: a book chosen while the last loan is saved stays chosen', async ({ page }) => {
  await desk(page)
  await delayNext(page, 'lend', 1500)
  await confirmLoan(page).click()
  await choose(page, 'Book', 'black beauty', /Black Beauty/)
  await expect(toast(page, /^Lent/)).toBeVisible()
  await expect(page.getByTestId('summary')).toContainText('Black Beauty')
})

test('S8: a due date chosen by hand survives a change of the borrow date', async ({ page }) => {
  await desk(page)
  await page.locator('#lend_due').fill('20 Jan 2027')
  await page.keyboard.press('Tab')
  await page.locator('#lend_borrowed').fill('28 Dec 2026')
  await page.keyboard.press('Tab')
  await expect(page.locator('#lend_due')).toHaveValue('20 Jan 2027')
})

test('S8: the chosen reader is still there after a visit elsewhere', async ({ page }) => {
  await page.goto('/lend')
  await choose(page, 'Reader', 'belmo', /Yara Belmonte/)
  await expect(page).toHaveURL('/lend?reader=r11')
  await menu(page, 'Books').click()
  await loaded(page)
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Yara Belmonte’s books' })).toBeVisible()
})

test('S9: a book that leaves the search gives the focus to the list', async ({ page }) => {
  await page.goto('/books?q=roughing')
  await loaded(page)
  await page.getByRole('button', { name: 'Edit Roughing It' }).click()
  await page.getByRole('textbox', { name: 'Title' }).fill('Quick Charts')
  await page.getByRole('button', { name: 'Save book' }).click()
  await expect(page.getByText('No matching books')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Book list' })).toBeFocused()
})

test('S9: after a renewal the focus stays on the button', async ({ page }) => {
  await page.goto('/loans?q=yara')
  await loaded(page)
  const button = page.getByRole('button', { name: /^Renew Đại Việt/ })
  await button.click()
  await page.getByRole('button', { name: 'Renew', exact: true }).click()
  await expect(page.getByRole('cell', { name: '23 Jan 2027' })).toBeVisible()
  await expect(button).toBeFocused()
})

test('S11: the link above the list names what is hidden', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Recent activity')).toBeVisible()
  await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('library-desk')!)
    for (const loan of data.loans) if (!loan.returned) loan.due = '2026-12-29'
    localStorage.setItem('library-desk', JSON.stringify(data))
  })
  await page.reload()
  await expect(page.getByRole('link', { name: 'All 16 loans due today' })).toHaveAttribute('href', '/loans?view=due-today')
})
