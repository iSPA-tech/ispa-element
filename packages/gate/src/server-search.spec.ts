import { expect, test, type Page } from '@playwright/test'
import type { SearchWindow } from '../../../apps/docs/src/behaviour/server-search.ts'

// A field whose options come from a server: search A, its answer is shown, then B is typed and Enter pressed before B has answered. An option of A
// must not be taken as a result of B. The page is apps/docs/src/behaviour/server-search.*, where the test decides when an answer arrives.

const errors = new WeakMap<Page, string[]>()
test.beforeEach(({ page }) => {
  const list: string[] = []
  errors.set(page, list)
  page.on('pageerror', (error) => list.push(error.message))
})
test.afterEach(({ page }) => expect(errors.get(page)).toEqual([]))

const field = (page: Page) => page.getByRole('combobox', { name: 'Person' })
const option = (page: Page, name: string) => page.getByRole('option', { name, exact: true })
const value = (page: Page) => page.getByTestId('value')
const active = (page: Page) =>
  field(page).evaluate((el) => {
    const id = el.getAttribute('aria-activedescendant')
    return id ? document.getElementById(id)!.textContent!.trim() : null
  })
const answer = (page: Page, query: string) => page.evaluate((query) => (window as unknown as SearchWindow).answer(query), query)
const same = (page: Page, query: string) => page.evaluate((query) => (window as unknown as SearchWindow).same(query), query)
const fail = (page: Page) => page.evaluate(() => (window as unknown as SearchWindow).fail())
const asked = (page: Page) => page.evaluate(() => (window as unknown as SearchWindow).asked)

async function open(page: Page, adapter: string, signal: string, kind = 'select') {
  await page.goto(`/behaviour.html?page=${adapter}-server-search&signal=${signal}&kind=${kind}`)
  await field(page).click()
}
/** A was searched and answered, and B is typed. */
async function searchAThenB(page: Page) {
  await field(page).pressSequentially('an')
  await answer(page, 'an')
  await expect(option(page, 'Anna')).toBeVisible()
  await expect(option(page, 'Bob')).toHaveCount(0)
  await field(page).fill('b')
}

for (const adapter of ['vue', 'react']) {
  for (const signal of ['none', 'loading', 'query']) {
    test.describe(`${adapter}, signal ${signal}`, () => {
      test(`${adapter} ${signal}: Enter before the answer chooses nothing and does not send the form; after it, the first result`, async ({ page }) => {
        await open(page, adapter, signal)
        await searchAThenB(page)
        expect(await active(page)).toBeNull()
        await field(page).press('Enter')
        await expect(value(page)).toHaveText(/^(null|\[\])$/)
        await answer(page, 'b')
        await expect.poll(() => active(page)).toBe('Abby')
        await field(page).press('Enter')
        await expect(value(page)).toHaveText('"abby"')
        await expect(page.getByTestId('sent')).toHaveText('0')
      })

      test(`${adapter} ${signal}: the same result for two texts can be chosen`, async ({ page }) => {
        await open(page, adapter, signal)
        await field(page).fill('ann')
        await answer(page, 'ann')
        await field(page).fill('anna')
        await answer(page, 'anna')
        await expect.poll(() => active(page)).toBe('Anna')
        await field(page).press('Enter')
        await expect(value(page)).toHaveText('"anna"')
      })

      test(`${adapter} ${signal}: a chosen value keeps its label when the options no longer hold it`, async ({ page }) => {
        await open(page, adapter, signal)
        await field(page).fill('ann')
        await answer(page, 'ann')
        await option(page, 'Anna').click()
        await expect(value(page)).toHaveText('"anna"')
        await field(page).fill('bo')
        await answer(page, 'bo')
        await field(page).press('Escape')
        await expect(value(page)).toHaveText('"anna"')
        await expect(page.locator('[data-part="value"]')).toHaveText('Anna')
        await expect(field(page)).toHaveAccessibleDescription('Anna')
      })
    })
  }

  // With `loading` or the text of the answer, the old rows cannot be pointed at either.
  for (const signal of ['loading', 'query']) {
    test(`${adapter} ${signal}: a click and the arrows do not take an old option`, async ({ page }) => {
      await open(page, adapter, signal)
      await searchAThenB(page)
      await expect(option(page, 'Anna')).toHaveAttribute('aria-disabled', 'true')
      await option(page, 'Anna').click({ force: true })
      await field(page).press('ArrowDown')
      expect(await active(page)).toBeNull()
      await field(page).press('Enter')
      await expect(value(page)).toHaveText('null')
    })
  }

  // Without the text of the answer nobody can tell an old answer from a new one. What holds in every page: Enter takes nothing that was listed before the text.
  for (const signal of ['none', 'loading', 'query']) {
    test(`${adapter} ${signal}: after a failed request Enter chooses nothing, and the retry is offered`, async ({ page }) => {
      await open(page, adapter, signal)
      await searchAThenB(page)
      await fail(page)
      await field(page).press('Enter')
      await expect(value(page)).toHaveText('null')
      await field(page).fill('bo')
      await answer(page, 'bo')
      await expect.poll(() => active(page)).toBe('Bob')
    })

    test(`${adapter} ${signal}: a Vietnamese name with spaces is asked for and chosen, and a space at the end is no other text`, async ({ page }) => {
      await open(page, adapter, signal)
      await field(page).fill('đặng thị')
      await answer(page, 'đặng thị')
      await expect.poll(() => active(page)).toBe('Đặng Thị Ngọc Hân')
      await field(page).fill('đặng thị ')
      expect(await asked(page)).toEqual(['đặng thị', 'đặng thị '])
      if (signal !== 'loading') await expect.poll(() => active(page)).toBe('Đặng Thị Ngọc Hân')
      await answer(page, 'đặng thị ')
      await field(page).press('Enter')
      await expect(value(page)).toHaveText('"đặng thị ngọc hân"')
    })

    test(`${adapter} ${signal}: an answer after the field has left the page does nothing`, async ({ page }) => {
      await open(page, adapter, signal)
      await field(page).fill('an')
      await page.evaluate(() => (window as unknown as SearchWindow).leave())
      await expect(field(page)).toHaveCount(0)
      await answer(page, 'an')
      await expect(page.getByRole('option')).toHaveCount(0)
    })
  }

  test(`${adapter} query: a server that gives the text back with its marks put together has answered`, async ({ page }) => {
    await open(page, adapter, 'query')
    await field(page).fill('đặng'.normalize('NFD'))
    await answer(page, 'đặng')
    await expect.poll(() => active(page)).toBe('Đặng Thị Ngọc Hân')
  })

  test(`${adapter} none: an arrow and Enter still choose, so a page that gives no signal can be used`, async ({ page }) => {
    await open(page, adapter, 'none')
    await field(page).fill('x')
    await field(page).press('ArrowDown')
    await field(page).press('Enter')
    await expect(value(page)).toHaveText('"anna"')
  })

  test(`${adapter} query: a late answer of the older text and a failed request offer nothing, and a retry does`, async ({ page }) => {
    await open(page, adapter, 'query')
    await field(page).fill('al')
    await field(page).fill('bo')
    await answer(page, 'al')
    await expect(option(page, 'Alan')).toHaveAttribute('aria-disabled', 'true')
    await field(page).press('Enter')
    await fail(page)
    await field(page).press('Enter')
    await expect(value(page)).toHaveText('null')
    await answer(page, 'bo')
    await expect.poll(() => active(page)).toBe('Bob')
    // The answers in the other order: the newer one was shown, then the older one replaces it.
    await answer(page, 'al')
    await expect.poll(() => active(page)).toBeNull()
    await field(page).press('Enter')
    await expect(value(page)).toHaveText('null')
  })

  test(`${adapter} query: an empty answer, the emptied text, and the list closed and opened again`, async ({ page }) => {
    await open(page, adapter, 'query')
    await field(page).fill('zz')
    await answer(page, 'zz')
    await expect(page.locator('[data-part="empty"]')).toBeVisible()
    await field(page).press('Enter')
    // Erasing the text is a search as well.
    await field(page).fill('bo')
    await answer(page, 'bo')
    await field(page).fill('')
    await field(page).press('Enter')
    await expect(value(page)).toHaveText('null')
    await answer(page, '')
    await expect(option(page, 'Anna')).not.toHaveAttribute('aria-disabled')
    // Closing drops the text without a search: what answered the last one can be chosen.
    await field(page).fill('be')
    await answer(page, 'be')
    await field(page).press('Escape')
    await field(page).press('ArrowDown')
    await expect(option(page, 'Bella')).not.toHaveAttribute('aria-disabled')
    expect(await asked(page)).toEqual(['zz', 'bo', '', 'be'])
    // Closed before the answer: the old rows are still not the answer.
    await field(page).fill('an')
    await field(page).press('Escape')
    await field(page).press('ArrowDown')
    await expect(option(page, 'Bella')).toHaveAttribute('aria-disabled', 'true')
    await answer(page, 'an')
    await option(page, 'Anna').click()
    await expect(value(page)).toHaveText('"anna"')
  })

  test(`${adapter} query: the text alone tells an answer, also when the list is the same one`, async ({ page }) => {
    await open(page, adapter, 'query')
    await field(page).fill('an')
    await answer(page, 'an')
    await expect.poll(() => active(page)).toBe('Anna')
    // A typing error that is corrected: the options are for this text again, and the page has nothing to send.
    await field(page).fill('anx')
    await expect.poll(() => active(page)).toBeNull()
    await field(page).fill('an')
    await expect.poll(() => active(page)).toBe('Anna')
    // The answer for the next text is the same array.
    await field(page).fill('ann')
    await expect.poll(() => active(page)).toBeNull()
    await same(page, 'ann')
    await expect.poll(() => active(page)).toBe('Anna')
    await field(page).press('Enter')
    await expect(value(page)).toHaveText('"anna"')
  })

  test(`${adapter} query: the same text again after a choice offers its first option at once`, async ({ page }) => {
    await open(page, adapter, 'query', 'multiple')
    await field(page).fill('b')
    await answer(page, 'b')
    await expect.poll(() => active(page)).toBe('Abby')
    await field(page).press('Enter')
    await expect(value(page)).toHaveText('["abby"]')
    await field(page).fill('b')
    await expect.poll(() => active(page)).toBe('Abby')
  })

  test(`${adapter} query: several values stay while another text is searched`, async ({ page }) => {
    await open(page, adapter, 'query', 'multiple')
    await searchAThenB(page)
    await field(page).press('Enter')
    await expect(value(page)).toHaveText('[]')
    await answer(page, 'b')
    await expect.poll(() => active(page)).toBe('Abby')
    await field(page).press('Enter')
    await expect(value(page)).toHaveText('["abby"]')
    await field(page).fill('an')
    await field(page).press('Enter')
    await answer(page, 'an')
    await expect.poll(() => active(page)).toBe('Anna')
    await field(page).press('Enter')
    await expect(value(page)).toHaveText('["abby","anna"]')
    // Abby is no longer among the options.
    await expect(page.locator('[data-part="tag"]')).toHaveText(['Abby', 'Anna'])
  })
}

test('vue: a tag that is typed does not wait for the server', async ({ page }) => {
  await open(page, 'vue', 'query', 'tags')
  await searchAThenB(page)
  await field(page).press('Enter')
  await expect(value(page)).toHaveText('["b"]')
})

for (const signal of ['none', 'loading', 'query'])
  test(`vue ${signal}: a tag with the name of a listed option can be entered before the answer`, async ({ page }) => {
    await open(page, 'vue', signal, 'tags')
    await field(page).fill('Bob')
    await expect.poll(() => active(page)).toBe('Bob')
    await field(page).press('Enter')
    await expect(value(page)).toHaveText('["bob"]')
  })

test.describe('vue auto-complete', () => {
  for (const signal of ['none', 'query']) {
    test(`vue auto ${signal}: an old suggestion does not stay active under new text`, async ({ page }) => {
      await open(page, 'vue', signal, 'auto')
      await field(page).fill('an')
      await answer(page, 'an')
      await field(page).press('ArrowDown')
      expect(await active(page)).toBe('Anna')
      await field(page).fill('b')
      expect(await active(page)).toBeNull()
      // With no active suggestion Enter is the form's, which sends what was typed.
      await field(page).press('Enter')
      await expect(value(page)).toHaveText('"b"')
      await expect(page.getByTestId('sent')).toHaveText('1')
    })
  }

  test('vue auto query: an old suggestion cannot be taken, the new one can', async ({ page }) => {
    await open(page, 'vue', 'query', 'auto')
    await field(page).fill('an')
    await answer(page, 'an')
    await field(page).fill('b')
    await option(page, 'Anna').click({ force: true })
    await field(page).press('ArrowDown')
    expect(await active(page)).toBeNull()
    await expect(value(page)).toHaveText('"b"')
    await answer(page, 'b')
    await field(page).press('ArrowDown')
    await field(page).press('Enter')
    await expect(value(page)).toHaveText('"abby"')
  })
})
