// The browser tests of the reference admin, by role and label. The same file runs against the Vue and the React
// application; `e2e/parity.e2e.ts` fails when the two copies differ.
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

type Api = { calls: Array<{ kind: string }>; setMode: (mode: string) => void; delayNext: (kind: string, ms: number) => void }

const errors: string[] = []
test.beforeEach(({ page }) => {
  errors.length = 0
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text())
  })
})
test.afterEach(() => expect(errors).toEqual([]))

const dialog = (page: Page) => page.getByRole('dialog')
const count = (page: Page) => page.getByTestId('count')
const search = (page: Page) => page.getByRole('search').getByRole('textbox', { name: 'Search products' })
const editButton = (page: Page, name: string) => page.getByRole('button', { name: `Edit ${name}`, exact: true })
const currentPage = (page: Page) => page.locator('[aria-current="page"]:not(a)')
const calls = (page: Page, kind: string) => page.evaluate((k) => (window as unknown as { fakeApi: Api }).fakeApi.calls.filter((c) => c.kind === k).length, kind)
const setMode = (page: Page, mode: string) => page.evaluate((m) => (window as unknown as { fakeApi: Api }).fakeApi.setMode(m), mode)
const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true })
const price = (page: Page) => page.getByRole('spinbutton', { name: 'Price (USD)' })
const stock = (page: Page) => page.getByRole('spinbutton', { name: 'Stock' })
const save = (page: Page) => page.getByRole('button', { name: 'Save', exact: true })

async function openList(page: Page, address = '/products') {
  await page.goto(address)
  await expect(count(page)).toHaveText(/\d+ products?$/)
}
async function choose(page: Page, combobox: string, option: string) {
  await page.getByRole('combobox', { name: combobox, exact: true }).click()
  await page.getByRole('option', { name: option, exact: true }).click()
}
async function fill(page: Page, values: { name: string; sku: string; price: string }) {
  await field(page, 'Name').fill(values.name)
  await field(page, 'SKU').fill(values.sku)
  await choose(page, 'Category', 'Home')
  await price(page).fill(values.price)
  await stock(page).fill('5')
}
async function openCreate(page: Page) {
  await page.getByRole('button', { name: 'New product' }).click()
  await expect(field(page, 'Name')).toBeFocused()
}
/** Like `fill`, inside the dialog: the list behind it has a filter named Category too. */
async function fillDialog(page: Page, values: { name: string; sku: string; price: string }) {
  await field(page, 'Name').fill(values.name)
  await field(page, 'SKU').fill(values.sku)
  await dialog(page).getByRole('combobox', { name: 'Category' }).click()
  await page.getByRole('option', { name: 'Home', exact: true }).click()
  await price(page).fill(values.price)
  await stock(page).fill('5')
}

test.describe('dashboard', () => {
  test('shows the figures and the recent activity', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
    await expect(page.getByText('Active products')).toBeVisible()
    await expect(page.getByText('Stock value')).toBeVisible()
    await expect(page.getByRole('list', { name: 'Recent activity' }).getByRole('listitem')).toHaveCount(5)
  })

  test('shows an error and loads on Retry', async ({ page }) => {
    await page.goto('/?simulate=fail-read')
    await expect(page.getByText('The dashboard did not load')).toBeVisible()
    await setMode(page, 'normal')
    await page.getByRole('button', { name: 'Retry' }).click()
    await expect(page.getByText('Stock value')).toBeVisible()
  })

  test('has an empty state', async ({ page }) => {
    await page.goto('/?simulate=empty')
    await expect(page.getByText('No activity yet')).toBeVisible()
  })
})

test.describe('list', () => {
  test('searches, filters and pages, and keeps the query in the address', async ({ page }) => {
    await openList(page)
    await expect(count(page)).toHaveText('47 products')
    await page.getByRole('button', { name: '2', exact: true }).click()
    await expect(currentPage(page)).toHaveText('2')
    await expect(page).toHaveURL(/page=2/)
    await search(page).fill('speaker')
    await search(page).press('Enter')
    await expect(count(page)).toHaveText('8 products')
    await expect(page).toHaveURL(/\?q=speaker$/)
    await choose(page, 'Status', 'Draft')
    await expect(page).toHaveURL(/status=draft/)
    await expect(count(page)).toHaveText(/^[1-7] products?$/)
    await page.goBack()
    await expect(count(page)).toHaveText('8 products')
  })

  test('sorts by price on the server', async ({ page }) => {
    await openList(page)
    await page.getByRole('columnheader', { name: /Price/ }).getByRole('button').click()
    await expect(page).toHaveURL(/sort=price&order=ascend/)
    await expect(count(page)).toHaveText('47 products')
    const prices = async () => (await page.locator('tbody tr td:nth-child(5)').allInnerTexts()).map((text) => Number(text.replace(/[$,]/g, '')))
    await expect.poll(async () => String(await prices())).toBe(String([...(await prices())].sort((a, b) => a - b)))
    await page.getByRole('columnheader', { name: /Price/ }).getByRole('button').click()
    await expect(page).toHaveURL(/order=descend/)
  })

  test('drops the answer of an older request', async ({ page }) => {
    await openList(page)
    await page.evaluate(() => (window as unknown as { fakeApi: Api }).fakeApi.delayNext('list', 1200))
    await search(page).fill('speaker')
    await search(page).press('Enter')
    await search(page).fill('desk')
    await search(page).press('Enter')
    await expect(count(page)).toHaveText('7 products')
    // Longer than the held answer for "speaker", which has 8 rows.
    await page.waitForTimeout(1500)
    await expect(count(page)).toHaveText('7 products')
    await expect(editButton(page, 'Flint Desk 6')).toBeVisible()
  })

  test('tells "nothing matches" from "no products", and loads again after a failure', async ({ page }) => {
    await openList(page)
    await search(page).fill('zzz')
    await search(page).press('Enter')
    await expect(page.getByText('No matching products')).toBeVisible()
    await page.getByRole('button', { name: 'Clear filters' }).click()
    await expect(count(page)).toHaveText('47 products')

    await page.goto('/products?simulate=empty')
    await expect(page.getByText('No products yet')).toBeVisible()

    await page.goto('/products?simulate=fail-read')
    await expect(page.getByText('The products did not load.')).toBeVisible()
    await setMode(page, 'normal')
    await page.getByRole('button', { name: 'Retry' }).click()
    await expect(count(page)).toHaveText('47 products')
  })
})

test.describe('create and edit', () => {
  test('creates a product in the dialog', async ({ page }) => {
    await openList(page)
    await openCreate(page)
    await fillDialog(page, { name: 'Test Lamp', sku: 'HOM-9001', price: '12.5' })
    await save(page).click()
    await expect(dialog(page)).toHaveCount(0)
    await expect(page.getByText('Product created').first()).toBeVisible()
    await expect(count(page)).toHaveText('48 products')
    await expect(editButton(page, 'Test Lamp')).toBeVisible()
  })

  test('shows the errors of required and asynchronous rules and sends nothing', async ({ page }) => {
    await openList(page)
    await openCreate(page)
    await save(page).click()
    for (const text of ['Enter a name.', 'Enter an SKU.', 'Choose a category.', 'Enter a price.', 'Enter the stock.']) {
      await expect(dialog(page).getByText(text).first()).toBeVisible()
    }
    await expect(field(page, 'Name')).toBeFocused()
    await field(page, 'SKU').fill('wrong')
    await field(page, 'SKU').blur()
    await expect(dialog(page).getByText(/three capital letters/).first()).toBeVisible()
    await field(page, 'SKU').fill('AUD-1001')
    await field(page, 'SKU').blur()
    await expect(dialog(page).getByText('This SKU is already used.').first()).toBeVisible()
    await expect(field(page, 'SKU')).toHaveAttribute('aria-invalid', 'true')
    expect(await calls(page, 'create')).toBe(0)
  })

  test('a refusal of the server keeps the values and shows the error at its field', async ({ page }) => {
    await openList(page)
    await openCreate(page)
    await fillDialog(page, { name: 'Free Lamp', sku: 'HOM-9002', price: '0' })
    await dialog(page).getByRole('radio', { name: 'Active' }).click()
    await save(page).click()
    await expect(dialog(page).getByText('An active product needs a price above zero.').first()).toBeVisible()
    await expect(field(page, 'Name')).toHaveValue('Free Lamp')
    await price(page).fill('3')
    await expect(dialog(page).getByText('An active product needs a price above zero.')).toHaveCount(0)
    await save(page).click()
    await expect(dialog(page)).toHaveCount(0)
  })

  test('a failed save keeps the values and can be sent again', async ({ page }) => {
    await openList(page)
    await editButton(page, 'Amber Speaker 1').click()
    await expect(field(page, 'Name')).toHaveValue('Amber Speaker 1')
    await setMode(page, 'fail-save')
    await field(page, 'Name').fill('Amber Renamed')
    await save(page).click()
    await expect(dialog(page).getByText(/did not save the change/)).toBeVisible()
    await expect(field(page, 'Name')).toHaveValue('Amber Renamed')
    await setMode(page, 'normal')
    await save(page).click()
    await expect(dialog(page)).toHaveCount(0)
    await expect(editButton(page, 'Amber Renamed')).toBeFocused()
  })

  test('a double click on Save sends one request', async ({ page }) => {
    await openList(page)
    await openCreate(page)
    await fillDialog(page, { name: 'Once Only', sku: 'HOM-9003', price: '4' })
    await save(page).dblclick()
    await expect(dialog(page)).toHaveCount(0)
    await expect(count(page)).toHaveText('48 products')
    expect(await calls(page, 'create')).toBe(1)
  })

  test('the keyboard goes through the dialog and the focus returns to where it came from', async ({ page }) => {
    await openList(page)
    await editButton(page, 'Birch Headset 2').focus()
    await page.keyboard.press('Enter')
    await expect(field(page, 'Name')).toBeFocused()
    await expect(field(page, 'Name')).toHaveValue('Birch Headset 2')
    const seen: string[] = []
    for (let i = 0; i < 20 && !(await save(page).evaluate((node) => node === document.activeElement)); i++) {
      await page.keyboard.press('Tab')
      // The focus stays inside the dialog.
      expect(await page.evaluate(() => Boolean(document.activeElement?.closest('dialog')))).toBe(true)
      seen.push(await page.evaluate(() => document.activeElement?.getAttribute('role') ?? document.activeElement!.tagName))
    }
    await expect(save(page)).toBeFocused()
    expect(seen).toContain('combobox')
    expect(seen).toContain('radio')
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toHaveCount(0)
    await expect(editButton(page, 'Birch Headset 2')).toBeFocused()
  })

  test('creates and edits on the full page', async ({ page }) => {
    await openList(page)
    await page.getByRole('button', { name: 'Full form' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'New product' })).toBeVisible()
    await fill(page, { name: 'Page Lamp', sku: 'HOM-9004', price: '20' })
    await save(page).click()
    await expect(page).toHaveURL(/\/products$/)
    await page.getByRole('link', { name: 'Page Lamp' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Edit product' })).toBeVisible()
    await expect(field(page, 'SKU')).toHaveValue('HOM-9004')
    await field(page, 'Name').fill('Page Lamp Two')
    await save(page).click()
    await expect(page.getByRole('link', { name: 'Page Lamp Two' })).toBeVisible()
  })

  test('the full page has a failed state with Retry and a not found state', async ({ page }) => {
    await page.goto('/products/p1?simulate=fail-read')
    await expect(page.getByText('The product did not load')).toBeVisible()
    await setMode(page, 'normal')
    await page.getByRole('button', { name: 'Retry' }).click()
    await expect(field(page, 'Name')).toHaveValue('Amber Speaker 1')
    await page.goto('/products/nope')
    await expect(page.getByText('Product not found')).toBeVisible()
  })

  test('a form that gives up on its own says so', async ({ page }, info) => {
    test.skip(info.config.metadata.framework !== 'vue', 'Only the Vue package has a form that can end with outOfDate.')
    test.setTimeout(90_000)
    await page.goto('/products/new')
    await fill(page, { name: 'Restless', sku: 'HOM-9005', price: '1' })
    await setMode(page, 'unstable')
    await save(page).click()
    await expect(page.getByText('The form changed while it was being checked. Please save again.')).toBeVisible({ timeout: 70_000 })
    expect(await calls(page, 'create')).toBe(0)
    // The development build of the library warns about the cycle that this simulation makes on purpose.
    const warned = errors.findIndex((text) => text.startsWith('[ispa-element] IForm: a submit was stopped'))
    if (warned >= 0) errors.splice(warned, 1)
    await setMode(page, 'normal')
    await save(page).click()
    await expect(page).toHaveURL(/\/products$/)
  })
})

test.describe('delete', () => {
  test('asks before deleting one product, and Cancel keeps it', async ({ page }) => {
    await openList(page)
    const button = page.getByRole('button', { name: 'Delete Amber Speaker 1', exact: true })
    await button.click()
    const panel = page.getByRole('dialog', { name: 'Delete Amber Speaker 1?' })
    await panel.getByRole('button', { name: 'Cancel' }).click()
    await expect(button).toBeFocused()
    expect(await calls(page, 'remove')).toBe(0)
    await button.click()
    await panel.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(count(page)).toHaveText('46 products')
    await expect(button).toHaveCount(0)
    await expect(page.getByRole('region', { name: 'Product list' })).toBeFocused()
  })

  test('a failed delete keeps the question open', async ({ page }) => {
    await openList(page)
    await setMode(page, 'fail-save')
    await page.getByRole('button', { name: 'Delete Amber Speaker 1', exact: true }).click()
    const panel = page.getByRole('dialog', { name: 'Delete Amber Speaker 1?' })
    await panel.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(page.getByText('The server did not delete. Try again.').first()).toBeVisible()
    await expect(panel).toBeVisible()
    await expect(count(page)).toHaveText('47 products')
    expect(await calls(page, 'remove')).toBe(1)
  })

  test('deletes the selected products', async ({ page }) => {
    await openList(page)
    const boxes = page.locator('tbody').getByRole('checkbox')
    await boxes.nth(0).check()
    await boxes.nth(1).check()
    await expect(page.getByText('2 selected')).toBeVisible()
    await page.getByRole('button', { name: 'Delete selected' }).click()
    const question = page.getByRole('alertdialog').or(page.getByRole('dialog'))
    await expect(question.getByText('Delete 2 products?')).toBeVisible()
    await question.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(count(page)).toHaveText('45 products')
    await expect(page.getByText('2 selected')).toBeHidden()
    expect(await calls(page, 'remove')).toBe(1)
  })
})

test('the dark theme is switched by a button and stays after a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  const toggle = page.getByRole('button', { name: /^Theme: Dark/ })
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  const light = await background()
  await toggle.click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  expect(await background()).not.toBe(light)
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
})

/** Page overflow, and controls that reach past the screen. */
const overflow = (page: Page) =>
  page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement
    const problems = scrollWidth > clientWidth ? [`page is ${scrollWidth}px in ${clientWidth}px`] : []
    const root = document.querySelector('dialog[open]') ?? document.querySelector('main')!
    for (const node of root.querySelectorAll<HTMLElement>('button, a, input, textarea')) {
      const box = node.getBoundingClientRect()
      // Parts hidden for the eye, and parts inside a box that scrolls by itself, are no overflow of the page.
      if (box.width <= 1 || node.closest('[inert]')) continue
      if (box.left < -0.5 || box.right > clientWidth + 0.5) problems.push(`${node.getAttribute('aria-label') || node.textContent?.trim() || node.id} is outside`)
    }
    return problems
  })

test('at 375px nothing reaches past the screen and the menu opens', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto('/')
  await expect(page.getByText('Stock value')).toBeVisible()
  expect(await overflow(page)).toEqual([])

  const menu = page.getByRole('button', { name: 'Open menu' })
  await menu.click()
  await dialog(page).getByRole('link', { name: 'Products' }).click()
  await expect(dialog(page)).toHaveCount(0)
  await expect(count(page)).toHaveText('47 products')
  expect(await overflow(page)).toEqual([])
  await page.locator('tbody').getByRole('checkbox').first().check()
  expect(await overflow(page)).toEqual([])

  await editButton(page, 'Amber Speaker 1').click()
  await expect(field(page, 'Name')).toHaveValue('Amber Speaker 1')
  expect(await overflow(page)).toEqual([])
  await save(page).scrollIntoViewIfNeeded()
  await expect(save(page)).toBeInViewport({ ratio: 1 })

  await page.goto('/products/new')
  await expect(field(page, 'Name')).toBeVisible()
  expect(await overflow(page)).toEqual([])
})

const axe = async (page: Page) => {
  // Let fades finish, so no colour is measured half way.
  await page.waitForTimeout(400)
  const { violations } = await new AxeBuilder({ page }).analyze()
  return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 4).join(' | ')}`)
}

for (const theme of ['light', 'dark'] as const) {
  test.describe(`axe, ${theme}`, () => {
    test.use({ colorScheme: theme })
    const pages: Array<[string, string, (page: Page) => Promise<unknown>]> = [
      ['dashboard', '/', (page) => expect(page.getByText('Stock value')).toBeVisible()],
      ['list', '/products', (page) => expect(count(page)).toHaveText('47 products')],
      ['new product page', '/products/new', (page) => expect(field(page, 'Name')).toBeVisible()],
      ['edit product page', '/products/p1', (page) => expect(field(page, 'Name')).toHaveValue('Amber Speaker 1')],
      ['not found page', '/nothing', (page) => expect(page.getByText('Page not found').first()).toBeVisible()],
    ]
    for (const [name, address, ready] of pages) {
      test(name, async ({ page }) => {
        await page.goto(address)
        await ready(page)
        expect(await axe(page)).toEqual([])
      })
    }
    test('dialog with errors', async ({ page }) => {
      await openList(page)
      await openCreate(page)
      await save(page).click()
      await expect(dialog(page).getByText('Enter a name.').first()).toBeVisible()
      expect(await axe(page)).toEqual([])
    })
  })
}
