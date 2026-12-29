import { expect, test, type Locator, type Page } from '@playwright/test'
import { answer, choose, chosen, dialog, doubleClick, fieldMessage, pickDay, sent, settle, watchErrors } from './helpers'

// Three edit dialogs with rules that only say `required` on numbers, a switch, lists and dates: the shape in which releases 2026.12.11 to
// 2026.12.18 refused to save.

type Form = {
  /** Checks that the dialog shows record 1. */
  loaded(box: Locator): Promise<void>
  /** Changes every field. */
  fill(page: Page, box: Locator): Promise<void>
  /** What the request of the filled form carries. */
  record: Record<string, unknown>
  /** The messages of record 2, which has nothing but a name. */
  missing: string[]
}
const number = (box: Locator, name: string) => box.getByRole('spinbutton', { name })

const forms: Record<string, Form> = {
  coupon: {
    async loaded(box) {
      await expect(box.getByLabel('Code')).toHaveValue('SPRING')
      await expect(number(box, 'Amount')).toHaveValue('10')
      await expect(chosen(box, 'Games')).toBeVisible()
      await expect(box.getByLabel('Start date')).toHaveValue('2030-03-01')
      await expect(box.getByLabel('End date')).toHaveValue('2030-03-31')
    },
    async fill(page, box) {
      await box.getByLabel('Code').fill('SUMMER')
      await number(box, 'Amount').fill('25')
      await choose(page, box.getByRole('combobox', { name: 'Category' }), 'Everything')
      // Tab after the start here; Enter after each end is the last case of this file.
      await box.getByLabel('Start date').fill('2030-06-01')
      await page.keyboard.press('Tab')
      await box.getByLabel('End date').fill('2030-06-30')
      await page.keyboard.press('Enter')
    },
    record: { code: 'SUMMER', amount: 25, categoryId: 0, days: ['2030-06-01', '2030-06-30'] },
    missing: ['Enter an amount', 'Choose a category', 'Choose the days'],
  },
  plan: {
    async loaded(box) {
      await expect(box.getByLabel('Name')).toHaveValue('Starter')
      await expect(number(box, 'Price')).toHaveValue('0')
      await expect(number(box, 'Seats')).toHaveValue('3')
      await expect(box.getByRole('switch', { name: 'Active' })).not.toBeChecked()
      await expect(box.getByLabel('First day')).toHaveValue('2030-01-15')
    },
    async fill(page, box) {
      await box.getByLabel('Name').fill('Free')
      await number(box, 'Price').fill('0')
      await number(box, 'Seats').fill('12')
      await box.getByRole('switch', { name: 'Active' }).click()
      await box.getByRole('switch', { name: 'Active' }).click()
      const day = box.getByLabel('First day')
      if (await day.inputValue()) await pickDay(page, day, 'January 20, 2030')
      else {
        await day.fill('2030-01-20')
        await day.press('Enter')
      }
    },
    record: { name: 'Free', price: 0, seats: 12, active: false, from: '2030-01-20' },
    missing: ['Please enter Price', 'Please enter Seats', 'Please enter First day'],
  },
  course: {
    async loaded(box) {
      await expect(box.getByLabel('Name')).toHaveValue('Sample course')
      await expect(number(box, 'Questions')).toHaveValue('20')
      await expect(number(box, 'Minutes')).toHaveValue('45')
      await expect(chosen(box, 'Basic')).toBeVisible()
      await expect(chosen(box, 'Reading')).toBeVisible()
    },
    async fill(page, box) {
      await box.getByLabel('Name').fill('Evening course')
      await number(box, 'Questions').fill('30')
      await number(box, 'Minutes').fill('60')
      await choose(page, box.getByRole('combobox', { name: 'Level' }), 'Advanced')
      await choose(page, box.getByRole('combobox', { name: 'Tags' }), 'Listening')
      await page.keyboard.press('Escape')
    },
    record: { name: 'Evening course', questions: 30, minutes: 60, levelId: 2, tagIds: [1, 3] },
    missing: ['Enter the number of questions', 'Enter the minutes', 'Choose a level', 'Choose a tag'],
  },
}

for (const [name, form] of Object.entries(forms))
  test.describe(name, () => {
    let noErrors: () => void
    test.beforeEach(async ({ page }) => {
      noErrors = watchErrors(page)
      await page.goto(`/?case=${name}`)
    })
    test.afterEach(() => noErrors())

    const open = async (page: Page, id: number) => {
      await page.getByRole('button', { name: `Edit ${id}` }).click()
      await expect(dialog(page)).toBeVisible()
      return dialog(page)
    }
    const save = (box: Locator) => box.getByRole('button', { name: 'Save' })

    test('shows the record, and saves it as it is with one request', async ({ page }) => {
      const box = await open(page, 1)
      await form.loaded(box)
      await save(box).click()
      await expect(box).toBeHidden()
      expect(await sent(page, 'save')).toHaveLength(1)
    })

    test('sends what was typed, with one request', async ({ page }) => {
      const box = await open(page, 1)
      await form.fill(page, box)
      await save(box).click()
      await expect(box).toBeHidden()
      expect(await sent(page, 'save')).toEqual([{ id: 1, ...form.record }])
    })

    test('names each missing value, sends nothing, and drops the messages as the values come', async ({ page }) => {
      const box = await open(page, 2)
      await save(box).click()
      for (const message of form.missing) await expect(fieldMessage(box, message)).toBeVisible()
      expect(await sent(page, 'save')).toEqual([])
      await form.fill(page, box)
      for (const message of form.missing) await expect(fieldMessage(box, message)).toBeHidden()
      await save(box).click()
      await expect(box).toBeHidden()
      expect(await sent(page, 'save')).toHaveLength(1)
    })

    test('a refused save shows the error and keeps what was typed, and a second press sends it again', async ({ page }) => {
      await answer(page, 'save', { fail: 'The server said no' })
      const box = await open(page, 1)
      await form.fill(page, box)
      await save(box).click()
      await expect(box.getByText('The server said no')).toBeVisible()
      expect(await sent(page, 'save')).toHaveLength(1)
      await save(box).click()
      await expect(box).toBeHidden()
      const wanted = { id: 1, ...form.record }
      expect(await sent(page, 'save')).toEqual([wanted, wanted])
    })

    test('a double click sends one request', async ({ page }) => {
      await answer(page, 'save', { delay: 200 })
      const box = await open(page, 1)
      await doubleClick(page, save(box))
      await expect(box).toBeHidden()
      await settle(page)
      expect(await sent(page, 'save')).toHaveLength(1)
    })

    test('Enter in a field and then a click on Save send one request', async ({ page }) => {
      await answer(page, 'save', { delay: 400 })
      const box = await open(page, 1)
      const at = (await save(box).boundingBox())!
      await box.getByRole('textbox').first().press('Enter')
      await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2)
      await page.keyboard.press('Enter')
      await expect(box).toBeHidden()
      await settle(page)
      expect(await sent(page, 'save')).toHaveLength(1)
    })
  })

// The range 1 to 31 March becomes June. The new start is after the old end, and the picker must not swap the two before the new end is there.
test('coupon: a later range typed with Enter after each end is saved as typed', async ({ page }) => {
  await page.goto('/?case=coupon')
  await page.getByRole('button', { name: 'Edit 1' }).click()
  const box = dialog(page)
  for (const [field, day] of [['Start date', '2030-06-01'], ['End date', '2030-06-30']] as const) {
    await box.getByLabel(field).fill(day)
    await box.getByLabel(field).press('Enter')
  }
  await box.getByRole('button', { name: 'Save' }).click()
  await expect(box).toBeHidden()
  expect(await sent(page, 'save')).toMatchObject([{ days: ['2030-06-01', '2030-06-30'] }])
})
