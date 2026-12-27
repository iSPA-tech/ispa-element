import { expect, test, type Page } from '@playwright/test'

const count = (page: Page) => page.getByTestId('count')
const dialog = (page: Page) => page.getByRole('dialog')
const editButton = (page: Page, name: string) => page.getByRole('button', { name: `Edit ${name}`, exact: true })
const filterName = (page: Page) => page.getByRole('search').getByLabel('Name')

/** The simulate control of the example makes its fake API fail once. */
async function failNextSave(page: Page) {
  await page.getByRole('combobox', { name: 'Simulate' }).click()
  await page.getByRole('option', { name: 'Fail next save' }).click()
}

/** Opens a record with the keyboard, so the focus is on the Edit button that opens the dialog. */
async function openEdit(page: Page, name: string) {
  await editButton(page, name).press('Enter')
  await expect(dialog(page).getByLabel('Name')).toHaveValue(name)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(count(page)).toHaveText('48 results')
})

test('filters the list by name', async ({ page }) => {
  await filterName(page).fill('briar')
  await filterName(page).press('Enter')
  await expect(count(page)).toHaveText('6 results')
  await expect(editButton(page, 'Briar Sample')).toBeVisible()
  await expect(editButton(page, 'Alder Sample')).toHaveCount(0)
  await expect(page).toHaveURL(/\?q=briar$/)
})

test('clearing the filters goes back to page 1 with all rows', async ({ page }) => {
  await page.goto('/?status=active&page=2')
  await expect(page.locator('[aria-current="page"]')).toHaveText('2')
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(count(page)).toHaveText('48 results')
  await expect(page.locator('[aria-current="page"]')).toHaveText('1')
  await expect(page).toHaveURL(/\/$/)
})

test('a failed save shows the error and keeps what was typed', async ({ page }) => {
  await failNextSave(page)
  await openEdit(page, 'Alder Sample')
  await dialog(page).getByLabel('Name').fill('Alder Renamed')
  await dialog(page).getByRole('button', { name: 'Save' }).click()
  await expect(dialog(page).getByText('The changes were not saved. What you typed is still here.')).toBeVisible()
  await expect(dialog(page).getByLabel('Name')).toHaveValue('Alder Renamed')
})

test('a retry saves, the row shows the new value and the focus returns to its Edit button', async ({ page }) => {
  await failNextSave(page)
  await openEdit(page, 'Alder Sample')
  await dialog(page).getByLabel('Name').fill('Alder Renamed')
  await dialog(page).getByRole('button', { name: 'Save' }).click()
  await dialog(page).getByRole('button', { name: 'Retry' }).click()
  await expect(dialog(page)).toHaveCount(0)
  await expect(editButton(page, 'Alder Renamed')).toBeVisible()
  await expect(editButton(page, 'Alder Renamed')).toBeFocused()
})

test('Escape on an unchanged record closes the dialog and returns the focus', async ({ page }) => {
  await openEdit(page, 'Briar Sample')
  await page.keyboard.press('Escape')
  await expect(dialog(page)).toHaveCount(0)
  await expect(editButton(page, 'Briar Sample')).toBeFocused()
})

test('when the saved row leaves the filters, the focus moves to the next row', async ({ page }) => {
  await filterName(page).fill('alder')
  await filterName(page).press('Enter')
  await expect(count(page)).toHaveText('6 results')
  await openEdit(page, 'Alder Sample')
  await dialog(page).getByLabel('Name').fill('Renamed Person')
  await dialog(page).getByRole('button', { name: 'Save' }).click()
  await expect(dialog(page)).toHaveCount(0)
  await expect(count(page)).toHaveText('5 results')
  await expect(editButton(page, 'Alder Testfield')).toBeFocused()
})

const listRequests = (page: Page) => page.evaluate(() => (window as unknown as { fakeApi: { listCalls: unknown[] } }).fakeApi.listCalls.length)
const currentPage = (page: Page) => page.locator('[aria-current="page"]')

test('back and forward restore the filters and the page with one request each', async ({ page }) => {
  await filterName(page).fill('sample')
  await filterName(page).press('Enter')
  await expect(count(page)).toHaveText('8 results')
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(count(page)).toHaveText('48 results')
  await page.getByRole('button', { name: '2', exact: true }).click()
  await expect(editButton(page, 'Cobalt Testfield')).toBeVisible()
  const entries = await page.evaluate(() => history.length)
  let requests = await listRequests(page)

  const restored = async (url: RegExp, results: string, current: string | null) => {
    await expect(page).toHaveURL(url)
    await expect(count(page)).toHaveText(results)
    if (current) await expect(currentPage(page)).toHaveText(current)
    expect(await listRequests(page)).toBe(++requests)
  }
  await page.goBack()
  await restored(/\/$/, '48 results', '1')
  await page.goBack()
  await restored(/\?q=sample$/, '8 results', null)
  await expect(filterName(page)).toHaveValue('sample')
  await page.goForward()
  await restored(/\/$/, '48 results', '1')
  await page.goForward()
  await restored(/\?page=2$/, '48 results', '2')
  expect(await page.evaluate(() => history.length)).toBe(entries)
})

test('applying the same filters again adds no history entry and no request', async ({ page }) => {
  await filterName(page).fill('briar')
  await filterName(page).press('Enter')
  await expect(count(page)).toHaveText('6 results')
  const before = [await page.evaluate(() => history.length), await listRequests(page)]
  await filterName(page).press('Enter')
  expect([await page.evaluate(() => history.length), await listRequests(page)]).toEqual(before)
})

// 640px stands for a 1280px window at 200% zoom, which halves the CSS pixels.
for (const width of [360, 390, 640, 768, 1280]) {
  test(`at ${width}px the page does not scroll sideways and the edit dialog fits`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 640 ? 360 : 800 })
    for (const lang of ['', '?lang=vi']) {
      await page.goto(`/${lang}`)
      await expect(page.locator('[data-edit-id]')).toHaveCount(10)
      expect(await outside(page, 'main')).toEqual([])
      await page.locator('[data-edit-id="p1"]').click()
      await expect(dialog(page).locator('#edit_name')).toBeVisible()
      expect(await outside(page, 'dialog[open]')).toEqual([])
      // A dialog taller than the screen must scroll to its last button.
      await dialog(page).locator('[data-test="save"]').scrollIntoViewIfNeeded()
      await expect(dialog(page).locator('[data-test="save"]')).toBeInViewport({ ratio: 1 })
    }
  })
}

/** Page overflow, and the controls under `root` that reach past the screen or cut their own text. */
function outside(page: Page, root: string) {
  return page.evaluate((selector) => {
    const problems: string[] = []
    const { scrollWidth, clientWidth } = document.documentElement
    if (scrollWidth > clientWidth) problems.push(`page is ${scrollWidth}px in ${clientWidth}px`)
    for (const node of document.querySelectorAll<HTMLElement>(`${selector} :is(button, a, input, [role="combobox"])`)) {
      const box = node.getBoundingClientRect()
      if (!box.width) continue
      const label = node.getAttribute('aria-label') || node.textContent?.trim() || node.id || node.tagName
      if (box.left < -0.5 || box.right > clientWidth + 0.5) problems.push(`${label} is outside the screen`)
      if (node.tagName === 'BUTTON' && node.scrollWidth > node.clientWidth + 1) problems.push(`${label} is clipped`)
    }
    return problems
  }, root)
}
