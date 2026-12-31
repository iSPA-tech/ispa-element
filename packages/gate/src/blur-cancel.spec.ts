import { expect, test, type Page } from '@playwright/test'

// The message of a field that is left moves what stands under it, and leaving the field is part of the press on that very button. Between the press and
// the release nothing may move, or the button gets no click. Every press here is one of the mouse itself, at one point.

const NAME = 'Please enter a name'
const log = (page: Page) => page.getByTestId('log').textContent()
async function open(page: Page, query = '') {
  await page.goto(`/behaviour.html?page=vue-blur-cancel${query}`)
  if (query.includes('in=page')) await page.getByLabel('Name').click()
  else {
    await page.getByRole('button', { name: 'Open' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    // The drawer slides in.
    await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== 'running'))
    await page.getByLabel('Name').focus()
  }
}
async function at(page: Page, name: string, role: 'button' | 'link' = 'button') {
  const box = (await page.getByRole(role, { name, exact: true }).boundingBox())!
  return [box.x + box.width / 2, box.y + 3] as const
}
/** Down, a moment as a person takes it, up. */
async function press(page: Page, name: string, role: 'button' | 'link' = 'button', hold = 80) {
  const point = await at(page, name, role)
  await page.mouse.move(...point)
  await page.mouse.down()
  await page.waitForTimeout(hold)
  const moved = await at(page, name, role)
  await page.mouse.up()
  return moved[1] - point[1]
}

for (const place of ['modal', 'drawer', 'page']) {
  test(`${place}: Cancel is pressed once with the focus in an empty required field`, async ({ page }) => {
    await open(page, `&in=${place}`)
    expect(await press(page, 'Cancel'), 'the button stays under the pointer').toBe(0)
    await expect.poll(() => log(page)).toBe('cancel')
    if (place !== 'page') {
      await expect(page.getByRole('dialog')).toBeHidden()
      await expect(page.getByRole('button', { name: 'Open' })).toBeFocused()
      // Opened again, the form has no message of the time before.
      await page.getByRole('button', { name: 'Open' }).click()
      await expect(page.getByText(NAME)).toHaveCount(0)
    }
  })
}

test('a link and the button of another form under the fields get their click', async ({ page }) => {
  await open(page)
  await press(page, 'Help', 'link')
  await expect.poll(() => log(page)).toBe('link')
  await expect(page.locator('[data-part=help]').getByText(NAME)).toBeVisible()
  await page.getByLabel('City').focus()
  await press(page, 'Search')
  await expect.poll(() => log(page)).toBe('link other form')
})

test('released elsewhere: nothing is done, and the message comes', async ({ page }) => {
  await open(page)
  await page.mouse.move(...(await at(page, 'Cancel')))
  await page.mouse.down()
  await page.waitForTimeout(80)
  await expect(page.locator('[data-part=help]')).toHaveCount(0)
  await page.mouse.move(...(await at(page, 'Help', 'link')))
  await page.mouse.move(400, 5)
  await page.mouse.up()
  await expect(page.locator('[data-part=help]').getByText(NAME)).toBeVisible()
  expect(await log(page)).toBe('')
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('a check that answers during the press does not move the button', async ({ page }) => {
  await open(page, '&check=150')
  // The field is left with the keyboard, the answer comes while the button is held.
  await page.keyboard.press('Tab')
  expect(await press(page, 'Cancel', 'button', 300)).toBe(0)
  await expect.poll(() => log(page)).toBe('check cancel')
})

test('a check that starts with the press: Cancel works, Save asks and refuses', async ({ page }) => {
  await open(page, '&check=100')
  await press(page, 'Save')
  await expect(page.locator('[data-part=help]').getByText(NAME)).toBeVisible()
  await expect.poll(() => log(page)).toContain('failed')
  expect(await log(page)).not.toContain('finish')
  await page.getByLabel('Name').focus()
  expect(await press(page, 'Cancel', 'button', 300)).toBe(0)
  await expect.poll(() => log(page)).toContain('cancel')
})

test('several messages and a summary: a field that is right again does not move the button either', async ({ page }) => {
  await open(page, '&summary')
  expect(await press(page, 'Save')).toBe(0)
  await expect(page.locator('[data-part=help]')).toHaveCount(2)
  await expect(page.locator('[data-part=summary] li')).toHaveCount(2)
  await expect.poll(() => log(page)).toBe('failed')
  await page.getByLabel('Name').fill('ABC')
  await expect(page.locator('[data-part=help]')).toHaveCount(1)
  await page.getByLabel('City').focus()
  expect(await press(page, 'Cancel')).toBe(0)
  await expect.poll(() => log(page)).toBe('failed cancel')
})

test('two messages in the space of the items, where one fits', async ({ page }) => {
  await open(page, '&gap=default')
  await page.getByLabel('Name').fill('a')
  expect(await press(page, 'Cancel')).toBe(0)
  await expect.poll(() => log(page)).toBe('cancel')
})

for (const adapter of ['vue', 'alpine']) {
  test(`${adapter}: the suggestion for an email comes after the press that leaves the field`, async ({ page }) => {
    if (adapter === 'vue') await open(page, '&email')
    else await page.goto('/behaviour.html?page=alpine-suggest')
    await page.getByLabel('Email').fill('ann@gmial.com')
    expect(await press(page, 'Cancel')).toBe(0)
    await expect.poll(() => log(page)).toBe('cancel')
    if (adapter === 'vue') return
    await expect(page.getByRole('button', { name: 'ann@gmail.com' })).toBeVisible()
    await press(page, 'ann@gmail.com')
    await expect(page.getByLabel('Email')).toHaveValue('ann@gmail.com')
    await expect(page.getByLabel('Email')).toBeFocused()
  })
}

test('Save of a right form sends it once, and the keyboard shows the message at once', async ({ page }) => {
  await open(page)
  await page.keyboard.press('Tab')
  await expect(page.locator('[data-part=help]').getByText(NAME)).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect.poll(() => log(page)).toBe('cancel')
  await page.getByRole('button', { name: 'Open' }).click()
  await page.getByLabel('Name').fill('BOOKS')
  await page.getByLabel('City').fill('Hue')
  await press(page, 'Save')
  await expect.poll(() => log(page)).toBe('cancel finish')
})

test('an answer that comes while Space is held on a button is shown after it', async ({ page }) => {
  await open(page, '&check=200')
  await page.keyboard.press('Tab')
  await page.getByRole('link', { name: 'Help' }).focus()
  await page.getByRole('button', { name: 'Search' }).focus()
  await page.keyboard.down('Space')
  await page.waitForTimeout(350)
  await page.keyboard.up('Space')
  await expect(page.locator('[data-part=help]').getByText(NAME)).toBeVisible()
})

test.describe('touch', () => {
  test.use({ hasTouch: true })
  test('a tap on Cancel is one', async ({ page }) => {
    test.skip(test.info().project.use.defaultBrowserType === 'firefox', 'Playwright has no touch in Firefox')
    await open(page)
    await page.touchscreen.tap(...(await at(page, 'Cancel')))
    await expect.poll(() => log(page)).toBe('cancel')
    await expect(page.getByRole('dialog')).toBeHidden()
  })
})
