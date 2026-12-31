// What the product review before the public launch found, one test or more per finding.
import { expect } from '@playwright/test'
import { delayNext, loaded, test, toast } from './helpers'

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
})

test.describe('a message with an action', () => {
  for (const touch of [false, true]) {
    test.describe(touch ? 'on a phone' : 'on a desktop', () => {
      if (touch) test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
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
})
