import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// `useIspaForm` in a browser: the keyboard, the focus, a server that answers late, a date that cannot be read, and a dialog.
type Global = { sent: Array<Record<string, unknown>>; answer: (errors?: Record<string, string>) => void }
const sent = (page: Page) => page.evaluate(() => (window as unknown as Global).sent.map(({ name, size, rows, day }) => ({ name, size, day, rows: (rows as Array<{ title: string }>).map((row) => row.title) })))
const answer = (page: Page, errors?: Record<string, string>) => page.evaluate((given) => (window as unknown as Global).answer(given), errors)
const alerts = (page: Page) => page.getByRole('alert').allTextContents()

test.beforeEach(async ({ page }) => {
  await page.goto('/behaviour.html?page=react-form')
  await expect(page.getByLabel('Name')).toBeVisible()
})
async function fill(page: Page) {
  await page.getByLabel('Name').fill('Ann')
  await page.getByRole('combobox', { name: 'Size' }).click()
  await page.getByRole('option', { name: 'Large' }).click()
  await page.getByLabel('Row 2').fill('Two')
}

test('Enter says what is wrong and goes to the first field; a right value takes its message away', async ({ page }) => {
  await page.getByLabel('Row 1').press('Enter')
  await expect(page.getByLabel('Name')).toBeFocused()
  expect(await alerts(page)).toEqual(['Please enter Name', 'Please enter Size', 'Please enter Row 2'])
  await expect(page.getByLabel('Name')).toHaveAccessibleDescription('Please enter Name')
  expect((await new AxeBuilder({ page }).include('#plain').analyze()).violations.map(({ id }) => id)).toEqual([])
  await page.getByLabel('Name').pressSequentially('taken')
  await expect.poll(() => alerts(page)).toEqual(['Taken', 'Please enter Size', 'Please enter Row 2'])
  await fill(page)
  await expect.poll(() => alerts(page)).toEqual([])
  expect(await sent(page)).toEqual([])
})

test('Enter pressed twice sends once; a refusal goes to its field and its row, also in a closed panel', async ({ page }) => {
  await fill(page)
  await page.getByLabel('Name').focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await expect.poll(() => sent(page)).toEqual([{ name: 'Ann', size: 'l', day: null, rows: ['One', 'Two'] }])
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Turn' }).click()
  await answer(page, { 'rows.0.title': 'Used' })
  await expect(page.getByLabel('Row 1')).toBeFocused()
  await expect(page.getByLabel('Row 1')).toHaveAccessibleDescription('Used')
  expect((await sent(page)).length).toBe(1)

  await page.keyboard.press('Enter')
  await expect.poll(async () => (await sent(page)).length).toBe(2)
  await answer(page, { note: 'Too long' })
  await expect(page.getByLabel('Note')).toBeFocused()
})

test('a date that cannot be read is not sent as the old one, and Undo takes the text away', async ({ page }) => {
  await fill(page)
  await page.getByLabel('Day').fill('never')
  await page.locator('#plain').getByRole('button', { name: 'Save' }).click()
  await expect(page.getByLabel('Day')).toHaveAttribute('aria-invalid', 'true')
  await page.waitForTimeout(150)
  expect(await sent(page)).toEqual([])
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByLabel('Day')).toHaveValue('')
  await expect(page.getByLabel('Name')).toHaveValue('')
  await fill(page)
  await page.getByLabel('Day').fill('2026-05-04')
  await page.locator('#plain').getByRole('button', { name: 'Save' }).click()
  await expect.poll(async () => (await sent(page)).length).toBe(1)
  expect(new Date((await page.evaluate(() => String((window as unknown as Global).sent[0]!.day)))).getMonth()).toBe(4)
})

test('in a dialog: the form of a closed dialog is gone, and a new one starts empty', async ({ page }) => {
  await page.getByRole('button', { name: 'Open' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Row 2').press('Enter')
  await expect(dialog.getByLabel('Name')).toBeFocused()
  await dialog.getByLabel('Name').fill('Bob')
  await dialog.getByRole('combobox', { name: 'Size' }).click()
  await dialog.getByRole('option', { name: 'Small' }).click()
  await dialog.getByLabel('Row 2').fill('Two')
  await dialog.getByLabel('Row 2').press('Enter')
  await expect.poll(async () => (await sent(page)).length).toBe(1)
  await answer(page)
  await expect(dialog).toBeHidden()
  await page.getByRole('button', { name: 'Open' }).click()
  await expect(dialog.getByLabel('Name')).toHaveValue('')
  await expect(dialog.getByRole('alert')).toHaveCount(0)
})
