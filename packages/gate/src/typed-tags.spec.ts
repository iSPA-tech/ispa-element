import { expect, test, type Page } from '@playwright/test'

// A select with `mode="tags"`: text that is typed and not entered must not get lost on the way out of the field or in a submit.

const field = (page: Page, name = 'Tags') => page.getByRole('combobox', { name })
const requestSubmit = (page: Page, form: string) => page.getByTestId(form).evaluate((form) => (form as HTMLFormElement).requestSubmit())

for (const [adapter, url] of [['vue', '/behaviour.html?page=vue-typed-tags'], ['blade', '/blade/behaviour/typed-tags.html']] as const) {
  test.describe(adapter, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(url)
      await expect(page.getByTestId('tags')).toHaveText('["old"]')
      await field(page).click()
    })

    test(`${adapter}: a click on Save sends the typed tag, once`, async ({ page }) => {
      await field(page).pressSequentially(' new ')
      await page.getByRole('button', { name: 'Save' }).click()
      await expect(page.getByTestId('sent')).toHaveText('["old","new"]')
      await expect(page.getByTestId('tags')).toHaveText('["old","new"]')
      await expect(field(page)).toHaveValue('')
    })

    test(`${adapter}: requestSubmit() with the focus in the field sends it, once`, async ({ page }) => {
      await field(page).pressSequentially('new')
      await requestSubmit(page, 'plain')
      await expect(page.getByTestId('sent')).toHaveText('["old","new"]')
      await field(page).blur()
      await expect(page.getByTestId('tags')).toHaveText('["old","new"]')
    })

    test(`${adapter}: Tab takes it, Escape drops it`, async ({ page }) => {
      await field(page).pressSequentially('new')
      await field(page).press('Tab')
      await expect(page.getByTestId('tags')).toHaveText('["old","new"]')
      await field(page).click()
      await field(page).pressSequentially('other')
      await field(page).press('Escape')
      await expect(field(page)).toHaveValue('')
      await field(page).press('Tab')
      await expect(page.getByTestId('tags')).toHaveText('["old","new"]')
    })

    test(`${adapter}: the name of an option is that option, a tag that is there stays, a disabled option is not taken`, async ({ page }) => {
      for (const [typed, now] of [['News', '["old","news"]'], ['news', '["old","news"]'], ['old', '["old","news"]'], ['Closed', '["old","news"]'], ['   ', '["old","news"]']] as const) {
        await field(page).click()
        await field(page).pressSequentially(typed)
        await field(page).blur()
        await expect(field(page)).toHaveValue('')
        await expect(page.getByTestId('tags')).toHaveText(now)
      }
    })

    test(`${adapter}: a press on an option takes the option and not the text`, async ({ page }) => {
      await field(page).pressSequentially('new')
      await page.getByRole('option', { name: 'News' }).click()
      await field(page).blur()
      await expect(page.getByTestId('tags')).toHaveText('["old","news"]')
    })

    test(`${adapter}: without tags the text is only a search`, async ({ page }) => {
      await field(page, 'Several').click()
      await field(page, 'Several').pressSequentially('News')
      await page.getByRole('button', { name: 'Save' }).click()
      await expect(page.getByTestId('sent')).toHaveText('["old"]')
      await expect(page.getByTestId('several')).toHaveText('[]')
      await expect(field(page, 'Several')).toHaveValue('')
    })
  })
}

for (const [adapter, url] of [['vue', '/behaviour.html?page=vue-typed-tags'], ['blade', '/blade/behaviour/typed-tags.html']] as const)
  test.describe(`${adapter} on a phone`, () => {
    test.use({ hasTouch: true, viewport: { width: 390, height: 800 } })
    test(`${adapter}: a tap on Save sends a tag that moves the button`, async ({ page }) => {
      await page.goto(url)
      const save = page.getByRole('button', { name: 'Save' })
      await field(page).tap()
      await field(page).pressSequentially('a tag that needs a line of its own')
      const before = (await save.boundingBox())!
      await page.touchscreen.tap(before.x + before.width / 2, before.y + before.height / 2)
      await expect(page.getByTestId('sent')).toHaveText('["old","a tag that needs a line of its own"]')
      await expect(page.locator('[data-part="tag"]')).toHaveCount(2)
      // The case is only a test when the button did move.
      const after = (await save.boundingBox())!
      expect(Math.abs(after.x - before.x) + Math.abs(after.y - before.y)).toBeGreaterThan(before.height / 2)
    })
  })

test('vue: an IForm sends it too, and its rule sees it', async ({ page }) => {
  await page.goto('/behaviour.html?page=vue-typed-tags')
  await field(page, 'Keywords').click()
  await field(page, 'Keywords').pressSequentially('one')
  await requestSubmit(page, 'form')
  await expect(page.getByTestId('finished')).toHaveText('{"tags":["one"]}')
  await field(page, 'Keywords').pressSequentially('two')
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByTestId('finished')).toHaveText('{"tags":["one"]} {"tags":["one","two"]}')
  await expect(page.getByText('Enter a keyword')).toHaveCount(0)
})
