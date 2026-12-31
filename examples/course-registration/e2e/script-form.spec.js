import AxeBuilder from '@axe-core/playwright'
import { expect } from '@playwright/test'
import { button, test, toast } from './desk.js'

// The student form, sent by a script, against the validation of Laravel.
const box = (input) => input.evaluate((el) => getComputedStyle(el.closest('[data-focus-ring]')).boxShadow)

test('422: messages at the fields, the focus, a corrected field, and then the student', async ({ page }) => {
  await page.goto('/students/create')
  const before = await page.locator('form.i-form').last().boundingBox()
  const calm = await box(page.getByLabel('Telephone'))
  await page.getByLabel('Name', { exact: false }).first().fill('')
  await page.getByLabel('Email').fill('nobody')
  await page.getByLabel('Email').press('Enter')
  await expect(page.getByLabel('Name', { exact: false }).first()).toBeFocused()
  await expect(page.getByLabel('Telephone')).toHaveAccessibleDescription('Enter a telephone number.')
  await expect(page.getByLabel('Telephone')).toHaveAttribute('aria-invalid', 'true')
  await expect.poll(() => box(page.getByLabel('Telephone'))).not.toBe(calm)
  // The message stands in the room that the margin had.
  expect((await page.locator('form.i-form').last().boundingBox()).height - before.height).toBeLessThan(30)
  expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id }) => id)).toEqual([])
  await page.screenshot({ path: 'test-results/script-form.png', fullPage: true })
  await page.getByLabel('Telephone').fill('(201) 555-0190')
  await expect(page.getByLabel('Telephone')).not.toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true')
  await page.getByLabel('Email').fill('nam@example.com')
  await page.getByLabel('Name', { exact: false }).first().fill('Nam Tran')
  await button(page, 'Add student').click()
  await expect(toast(page)).toContainText('Added Nam Tran.')
})

test('a late 422 says nothing about a corrected field, and a double press sends once', async ({ page }) => {
  await page.goto('/students/create')
  let sent = 0
  let release
  await page.route('**/students', async (route) => {
    if (route.request().method() !== 'POST') return route.continue()
    sent++
    await new Promise((done) => (release = done))
    await route.continue()
  })
  await button(page, 'Add student').dblclick()
  await expect.poll(() => typeof release).toBe('function')
  await page.getByLabel('Telephone').fill('555')
  release()
  await expect(page.getByLabel('Name', { exact: false }).first()).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByLabel('Telephone')).not.toHaveAttribute('aria-invalid', 'true')
  expect(sent).toBe(1)
})
