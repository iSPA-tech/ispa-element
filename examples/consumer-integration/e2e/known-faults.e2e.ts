import { expect, test } from '@playwright/test'
import { dialog, sent } from './helpers'

// Cases that fail on the packages of today. They are not skipped: a red line here is a fault to decide on or to fix, and the case moves to
// another spec when it is green.

// The range 1 to 31 March becomes June: the person types the new start and presses Enter, then types the new end and presses Enter. After the
// first Enter the picker holds 31 March to 1 June (it swaps the two), so the second Enter gives 31 March to 30 June, a start nobody typed.
// The contract speaks of the swap for days chosen in the calendar and does not mention this order of typing.
test('range picker: a later range typed with Enter after each end keeps the start that was typed', async ({ page }) => {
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
