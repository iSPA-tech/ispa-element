import { expect, test, type Page } from '@playwright/test'

type FakeApi = { listCalls: Array<{ q: string; status: string; page: number }> }
const requests = (page: Page) => page.evaluate(() => (window as unknown as { fakeApi: FakeApi }).fakeApi.listCalls)
const count = (page: Page) => page.getByTestId('count')
const currentPage = (page: Page) => page.locator('[aria-current="page"]:not(a)')
const filterName = (page: Page) => page.getByRole('search').getByLabel('Name')
/** Long enough for a request that should not be there to show up. */
const quiet = (page: Page) => page.waitForTimeout(300)

test('filters, pages, Back and Forward go through the router, one request each', async ({ page }) => {
  await page.goto('/people?keep=1')
  await expect(count(page)).toHaveText('48 results')
  const before = (await requests(page)).length
  await page.getByRole('button', { name: '2', exact: true }).click()
  await expect(currentPage(page)).toHaveText('2')
  await expect(page).toHaveURL('/people?keep=1&page=2')
  await expect(page.getByTestId('route')).toHaveText('/people?keep=1&page=2')
  await filterName(page).fill('briar')
  await filterName(page).press('Enter')
  await expect(count(page)).toHaveText('6 results')
  await expect(page.getByTestId('route')).toHaveText('/people?keep=1&q=briar')
  await page.goBack()
  await expect(count(page)).toHaveText('48 results')
  await expect(currentPage(page)).toHaveText('2')
  await expect(filterName(page)).toHaveValue('')
  await page.goForward()
  await expect(count(page)).toHaveText('6 results')
  await expect(filterName(page)).toHaveValue('briar')
  await quiet(page)
  expect((await requests(page)).slice(before).map(({ q, page: number }) => [q, number])).toEqual([['', 2], ['briar', 1], ['', 2], ['briar', 1]])
})

test('a deep link and a reload show the state of the address', async ({ page }) => {
  await page.goto('/people?status=active&page=2')
  for (const step of ['link', 'reload']) {
    if (step === 'reload') await page.reload()
    await expect(currentPage(page)).toHaveText('2')
    await expect(page).toHaveURL('/people?status=active&page=2')
    await quiet(page)
    const calls = await requests(page)
    expect(calls.length).toBeGreaterThan(0)
    expect(calls.every((call) => call.status === 'active' && call.page === 2)).toBe(true)
  }
})

test('leaving for another screen loads nothing, and Back brings the list back as it was', async ({ page }) => {
  await page.goto('/people?q=briar')
  await expect(count(page)).toHaveText('6 results')
  const before = (await requests(page)).length
  await page.getByRole('link', { name: 'About' }).click()
  await expect(page.getByRole('heading', { name: 'About' })).toBeVisible()
  await quiet(page)
  expect(await requests(page)).toHaveLength(before)
  await page.goBack()
  await expect(count(page)).toHaveText('6 results')
  await expect(filterName(page)).toHaveValue('briar')
})

test('a link of the menu to the same screen clears the query with one request', async ({ page }) => {
  await page.goto('/people?q=briar')
  await expect(count(page)).toHaveText('6 results')
  const before = (await requests(page)).length
  await page.getByRole('link', { name: 'People' }).click()
  await expect(count(page)).toHaveText('48 results')
  await expect(filterName(page)).toHaveValue('')
  await quiet(page)
  expect(await requests(page)).toHaveLength(before + 1)
})
