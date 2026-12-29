import { expect, test } from '@playwright/test'
import { answer, doubleClick, fieldMessage, sent, settle, watchErrors } from './helpers'

let noErrors: () => void
test.beforeEach(async ({ page }) => {
  noErrors = watchErrors(page)
  await page.goto('/?case=async-rule')
})
test.afterEach(() => noErrors())

test('a code the server refuses is not sent, and a free one is', async ({ page }) => {
  await page.getByLabel('Code').fill('TAKEN')
  await page.getByLabel('Uses').fill('0')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(fieldMessage(page.locator('main'), 'TAKEN is taken')).toBeVisible()
  await settle(page)
  expect(await sent(page, 'save')).toEqual([])
  await page.getByLabel('Code').fill('FREE')
  await expect(fieldMessage(page.locator('main'), 'TAKEN is taken')).toBeHidden()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect.poll(() => sent(page, 'save')).toEqual([{ code: 'FREE', uses: 0 }])
})

test('two presses while the server is still checking send the form once', async ({ page }) => {
  await page.getByLabel('Code').fill('FREE')
  await page.getByLabel('Uses').fill('3')
  await page.getByLabel('Uses').blur()
  await settle(page)
  await answer(page, 'check', { delay: 400 }, { delay: 200 })
  await answer(page, 'save', { delay: 300 })
  await doubleClick(page, page.getByRole('button', { name: 'Save' }))
  await expect.poll(() => sent(page, 'save')).toHaveLength(1)
  await page.waitForTimeout(800)
  expect(await sent(page, 'save')).toEqual([{ code: 'FREE', uses: 3 }])
})

test('the late refusal of an older code does not mark the code typed after it', async ({ page }) => {
  await answer(page, 'check', { delay: 600 }, { delay: 20 })
  const code = page.getByLabel('Code')
  await code.fill('TAKEN')
  await code.blur()
  await code.fill('FREE')
  await code.blur()
  await page.waitForTimeout(800)
  expect(await sent(page, 'check')).toEqual([{ code: 'TAKEN' }, { code: 'FREE' }])
  await expect(fieldMessage(page.locator('main'), 'TAKEN is taken')).toHaveCount(0)
  await expect(code).not.toHaveAttribute('aria-invalid', 'true')
})
