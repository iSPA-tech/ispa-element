import { expect, test, type Page } from '@playwright/test'

// What jsdom cannot show: Enter in a field sends a form, a framework renders between the listeners of a real click, and a dialog tells of its
// closing later. The pages are in apps/docs/src/behaviour; the Astro ones are a site of their own in packages/astro/test/behaviour.

/** Blade is the page that Laravel rendered, with the built plugin and Alpine as plain scripts; Astro is the page and the script that `astro build` wrote. */
const rendered: Record<string, string> = { blade: '/blade/behaviour', astro: '/astro-behaviour' }
const urlOf = (adapter: string, name = 'form') => (adapter in rendered ? `${rendered[adapter]}/${name}.html` : `/behaviour.html?page=${adapter}`)

// No page of this spec may raise an error of its own: a rejected OK is an answer, not an error.
const pageErrors = new WeakMap<Page, string[]>()
test.beforeEach(({ page }) => {
  const errors: string[] = []
  pageErrors.set(page, errors)
  page.on('pageerror', (error) => errors.push(error.message))
})
test.afterEach(({ page }) => expect(pageErrors.get(page)).toEqual([]))

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

/** A real press of the mouse. `click()` of Playwright waits for a button that is `aria-disabled`. */
async function press(page: Page, name: string): Promise<void> {
  const box = (await button(page, name).boundingBox())!
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
}

/** Opens the form of an adapter. `sent` gives the `submit` events that reached the page, and the requests that left the browser. */
async function openForm(page: Page, adapter: string, name = 'form') {
  let requests = 0
  await page.route('**/behaviour-sent*', (route) => {
    requests++
    return route.fulfill({ status: 204 })
  })
  await page.goto(urlOf(adapter, name))
  await expect(button(page, 'Publish')).toBeVisible()
  if (adapter === 'svelte') await expect(page.locator('html[data-ready]')).toBeAttached()
  await page.evaluate(() => {
    const counter = Object.assign(window, { submits: 0 })
    document.querySelector('form')!.addEventListener('submit', () => counter.submits++)
  })
  const sent = async () => {
    // Longer than the browser takes to start a request to its own server, so that one too many is seen.
    await page.waitForTimeout(150)
    return { submits: await page.evaluate(() => (window as unknown as { submits: number }).submits), requests }
  }
  return { sent, field: page.getByRole('textbox', { name: 'Title' }), busy: () => expect(button(page, 'Publish')).toHaveAttribute('aria-busy', 'true') }
}
const times = (count: number) => ({ submits: count, requests: count })

for (const adapter of ['vue', 'react', 'html', 'alpine', 'html-build', 'svelte', 'blade', 'astro']) {
  test.describe(`${adapter} form`, () => {
    test(`${adapter}: Enter in a field does not send the form while the second submit button is loading`, async ({ page }) => {
      const { sent, field, busy } = await openForm(page, adapter)
      // Enter sends this form when nothing is loading.
      await field.press('Enter')
      expect(await sent()).toEqual(times(1))
      await press(page, 'Start loading')
      await busy()
      await field.press('Enter')
      await field.press('Enter')
      expect(await sent()).toEqual(times(1))
      await press(page, 'Stop loading')
      await field.press('Enter')
      expect(await sent()).toEqual(times(2))
    })

    test(`${adapter}: the click that turns loading on sends the form once, and nothing sends it again while loading`, async ({ page }) => {
      const { sent, field, busy } = await openForm(page, adapter)
      await press(page, 'Publish')
      await busy()
      expect(await sent(), 'the first click').toEqual(times(1))
      await press(page, 'Publish')
      expect(await sent(), 'a second click').toEqual(times(1))
      await field.press('Enter')
      expect(await sent(), 'Enter in the field').toEqual(times(1))
      await press(page, 'Draft')
      expect(await sent(), 'the other submit button').toEqual(times(1))
      await page.evaluate(() => document.querySelector('form')!.requestSubmit())
      expect(await sent(), 'requestSubmit()').toEqual(times(1))
      await press(page, 'Stop loading')
      await press(page, 'Draft')
      expect(await sent(), 'after loading').toEqual(times(2))
    })

    test(`${adapter}: a double click sends the form once`, async ({ page }) => {
      const { sent, busy } = await openForm(page, adapter)
      await button(page, 'Publish').dblclick()
      await busy()
      expect(await sent()).toEqual(times(1))
    })

    for (const key of ['Enter', 'Space'])
      test(`${adapter}: ${key} on the button that turns loading on sends the form once`, async ({ page }) => {
        const { sent, busy } = await openForm(page, adapter)
        await button(page, 'Publish').focus()
        await page.keyboard.press(key)
        await busy()
        await page.keyboard.press(key)
        expect(await sent()).toEqual(times(1))
      })
  })
}

// No script of the page turns this loading on or off: the server wrote the button so.
for (const adapter of Object.keys(rendered))
  test(`${adapter}: a form whose submit button was rendered as loading is not sent`, async ({ page }) => {
    const { sent, field, busy } = await openForm(page, adapter, 'loading')
    await busy()
    await field.press('Enter')
    await press(page, 'Draft')
    await press(page, 'Publish')
    await page.evaluate(() => document.querySelector('form')!.requestSubmit())
    expect(await sent()).toEqual(times(0))
    // The same form is sent when the button is no longer loading, so it was the guard that held it.
    await button(page, 'Publish').evaluate((el) => ['aria-busy', 'aria-disabled'].forEach((name) => el.removeAttribute(name)))
    await field.press('Enter')
    expect(await sent()).toEqual(times(1))
  })

// A real Escape goes to the browser first: it may close a `<dialog>` by itself, and a second press is no longer the page's to prevent.
const asks: Record<string, (page: Page) => Promise<void>> = {
  Escape: (page) => page.keyboard.press('Escape'),
  Cancel: (page) => press(page, 'Cancel'),
  'the corner button': (page) => press(page, 'Close'),
  'a press on the dark area': (page) => page.mouse.click(5, 5),
}
test.describe('svelte modal', () => {
  type ModalWindow = Window & { answerOk: () => void; rejectOk: () => void; setOpen: (open: boolean) => void }
  const answerOk = (page: Page) => page.evaluate(() => (window as unknown as ModalWindow).answerOk())
  const dialog = (page: Page) => page.locator('dialog')

  test.beforeEach(async ({ page }) => {
    await page.goto('/behaviour.html?page=svelte-modal')
    await press(page, 'Open')
    await expect(dialog(page)).toHaveJSProperty('open', true)
    await press(page, 'OK')
    await expect(page.locator('output')).toHaveText('1')
  })

  /** The dialog is still open after everything that was on its way has arrived, and its next OK closes it. */
  async function expectStaysOpen(page: Page) {
    await page.waitForTimeout(150)
    await expect(dialog(page)).toHaveJSProperty('open', true)
    await expect(page.getByTestId('bound')).toHaveText('true')
    await press(page, 'OK')
    await expect(page.locator('output')).toHaveText('2')
    await answerOk(page)
    await expect(dialog(page)).toHaveJSProperty('open', false)
  }

  test('svelte modal: OK closes the dialog when its promise fulfils', async ({ page }) => {
    await page.waitForTimeout(150)
    await expect(dialog(page)).toHaveJSProperty('open', true)
    await answerOk(page)
    await expect(dialog(page)).toHaveJSProperty('open', false)
    await expect(page.getByTestId('bound')).toHaveText('false')
  })

  // Only the page can close the dialog while OK is pending.
  test('svelte modal: a late OK does not close a dialog that the page closed and a person opened again', async ({ page }) => {
    await page.evaluate(() => (window as unknown as ModalWindow).setOpen(false))
    await expect(page.getByTestId('bound')).toHaveText('false')
    await expect(dialog(page)).toHaveJSProperty('open', false)
    await press(page, 'Open')
    await expect(dialog(page)).toHaveJSProperty('open', true)
    await answerOk(page)
    await expectStaysOpen(page)
  })

  // The `close` event of the first dialog arrives when the second one is open already; it must not close it, with or without an OK that waits.
  for (const answered of [false, true])
    test(`svelte modal: a script closes and opens the dialog again before the close event, ${answered ? 'and the late OK fulfils' : 'no OK fulfils'}`, async ({ page }) => {
      const closedBefore = await page.evaluate(async (answered) => {
        const { setOpen, answerOk } = window as unknown as ModalWindow
        const dialog = document.querySelector('dialog')!
        let closed = false
        dialog.addEventListener('close', () => (closed = true), { once: true })
        // Svelte writes to the page in a microtask, so both changes are done before the browser sends `close`.
        setOpen(false)
        while (dialog.open) await Promise.resolve()
        setOpen(true)
        while (!dialog.open) await Promise.resolve()
        if (answered) answerOk()
        return closed
      }, answered)
      expect(closedBefore, 'the close event came too early for this test').toBe(false)
      await page.waitForTimeout(150)
      expect(await dialog(page).evaluate((el: HTMLDialogElement) => el.open)).toBe(true)
    })

  for (const [way, ask] of Object.entries(asks))
    test(`svelte modal: ${way} does not close the dialog while OK is pending, and does after a rejection`, async ({ page }) => {
      for (let i = 0; i < 3; i++) await ask(page)
      await page.waitForTimeout(150)
      await expect(dialog(page)).toHaveJSProperty('open', true)
      await expect(page.getByTestId('cancels')).toHaveText('0')
      await page.evaluate(() => (window as unknown as ModalWindow).rejectOk())
      await expect(button(page, 'Cancel')).toBeEnabled()
      await expect(dialog(page)).toHaveJSProperty('open', true)
      await ask(page)
      await expect(dialog(page)).toHaveJSProperty('open', false)
      await expect(page.getByTestId('cancels')).toHaveText('1')
      await expect(page.getByTestId('bound')).toHaveText('false')
    })
})

type OkWindow = Window & { answerOk: () => void; rejectOk: () => void; setOpen: (open: boolean) => void }

test.describe('react modal', () => {
  const dialog = (page: Page) => page.locator('dialog')
  const answer = (page: Page, how: 'answerOk' | 'rejectOk') => page.evaluate((how) => (window as unknown as OkWindow)[how](), how)
  const setOpen = (page: Page, open: boolean) => page.evaluate((open) => (window as unknown as OkWindow).setOpen(open), open)

  test.beforeEach(async ({ page }) => {
    await page.goto('/behaviour.html?page=react-modal')
    await press(page, 'Open')
    await expect(dialog(page)).toHaveJSProperty('open', true)
    await press(page, 'OK')
    await expect(page.locator('output')).toHaveText('1')
    await expect(button(page, 'OK')).toHaveAttribute('aria-busy', 'true')
  })

  for (const [way, ask] of Object.entries(asks))
    test(`react modal: ${way} does not close the dialog while OK is pending, and does after a rejection`, async ({ page }) => {
      for (let i = 0; i < 3; i++) await ask(page)
      await page.waitForTimeout(150)
      await expect(dialog(page)).toHaveJSProperty('open', true)
      await expect(page.getByTestId('cancels')).toHaveText('0')
      await answer(page, 'rejectOk')
      await expect(button(page, 'Cancel')).toBeEnabled()
      await expect(dialog(page)).toHaveJSProperty('open', true)
      await ask(page)
      await expect(dialog(page)).toHaveJSProperty('open', false)
      await expect(page.getByTestId('cancels')).toHaveText('1')
      await expect(page.getByTestId('bound')).toHaveText('false')
    })

  test('react modal: the page closes the dialog when the promise of OK fulfils', async ({ page }) => {
    await page.waitForTimeout(150)
    await expect(dialog(page)).toHaveJSProperty('open', true)
    await answer(page, 'answerOk')
    await expect(dialog(page)).toHaveJSProperty('open', false)
    await expect(page.getByTestId('cancels')).toHaveText('0')
  })

  test('react modal: a dialog that the page closed and opened again while OK is pending can be cancelled', async ({ page }) => {
    await setOpen(page, false)
    await expect(dialog(page)).toHaveJSProperty('open', false)
    await setOpen(page, true)
    await expect(dialog(page)).toHaveJSProperty('open', true)
    await expect(button(page, 'Cancel')).toBeEnabled()
    await press(page, 'Cancel')
    await expect(dialog(page)).toHaveJSProperty('open', false)
    await expect(page.getByTestId('cancels')).toHaveText('1')
  })
})

test.describe('blade dialog', () => {
  const dialog = (page: Page, id = 'waits') => page.locator(`dialog#${id}`)
  const answer = (page: Page, how: 'answerOk' | 'rejectOk') => page.evaluate((how) => (window as unknown as OkWindow)[how](), how)

  test.beforeEach(async ({ page }) => {
    await page.goto(urlOf('blade', 'dialog'))
    await press(page, 'Open')
    await expect(dialog(page)).toHaveJSProperty('open', true)
  })

  /** Presses OK of the dialog that waits, and checks that it is busy. */
  async function save(page: Page) {
    await press(page, 'OK')
    await expect(page.locator('output')).toHaveText('1')
    await expect(button(page, 'OK')).toHaveAttribute('aria-busy', 'true')
  }

  test('blade dialog: a busy OK takes no second press, and the dialog closes when the promise fulfils', async ({ page }) => {
    await save(page)
    await press(page, 'OK')
    await page.waitForTimeout(150)
    await expect(page.locator('output')).toHaveText('1')
    await expect(dialog(page)).toHaveJSProperty('open', true)
    await answer(page, 'answerOk')
    await expect(dialog(page)).toHaveJSProperty('open', false)
    await expect(page.getByTestId('cancels')).toHaveText('0')
  })

  test('blade dialog: after a rejection the dialog stays open and OK can be pressed again', async ({ page }) => {
    await save(page)
    await answer(page, 'rejectOk')
    await expect(button(page, 'OK')).not.toHaveAttribute('aria-busy', 'true')
    await expect(dialog(page)).toHaveJSProperty('open', true)
    await press(page, 'OK')
    await expect(page.locator('output')).toHaveText('2')
    await answer(page, 'answerOk')
    await expect(dialog(page)).toHaveJSProperty('open', false)
  })

  for (const [way, ask] of Object.entries(asks))
    test(`blade dialog: ${way} does not close the dialog while OK is pending, and does after a rejection`, async ({ page }) => {
      await save(page)
      for (let i = 0; i < 3; i++) await ask(page)
      await page.waitForTimeout(150)
      await expect(dialog(page)).toHaveJSProperty('open', true)
      await expect(page.getByTestId('cancels')).toHaveText('0')
      await answer(page, 'rejectOk')
      await expect(button(page, 'Cancel')).toBeEnabled()
      await expect(dialog(page)).toHaveJSProperty('open', true)
      await ask(page)
      await expect(dialog(page)).toHaveJSProperty('open', false)
      await expect(page.getByTestId('cancels')).toHaveText('1')
    })

  test('blade dialog: without wait, OK closes the dialog at once', async ({ page }) => {
    await press(page, 'Cancel')
    await expect(dialog(page)).toHaveJSProperty('open', false)
    await press(page, 'Open plain')
    await expect(dialog(page, 'plain')).toHaveJSProperty('open', true)
    await press(page, 'OK')
    await expect(page.locator('output')).toHaveText('1')
    await expect(dialog(page, 'plain')).toHaveJSProperty('open', false)
  })
})

type AskWindow = Window & { answerOk: () => void; rejectOk: () => void; submits: number; closes: number }

// The same question in every adapter: a popconfirm around "Delete" in a form, and an OK whose promise the test fulfils or rejects.
// Contract (popconfirm.md): a rejection is handled, the spinner stops and the popconfirm stays open, so the person can try again.
// `html-build` is the script of the HTML package as it is published.
for (const adapter of ['vue', 'react', 'html', 'html-build', 'alpine', 'blade', 'svelte', 'astro']) {
  test.describe(`${adapter} popconfirm`, () => {
    // Vue and React leave the form to the page. In the others OK lets the press of the submit button through, so the form is sent once.
    const sends = adapter === 'vue' || adapter === 'react' ? 0 : 1
    const panel = (page: Page) => page.getByRole('dialog')
    const answer = (page: Page, how: 'answerOk' | 'rejectOk') => page.evaluate((how) => (window as unknown as AskWindow)[how](), how)
    const oks = (page: Page) => page.locator('output')

    /** Opens the page and the question of `trigger`. `sent` gives the `submit` events of the form and the requests that left the browser. */
    async function openQuestion(page: Page, trigger = 'Delete') {
      let requests = 0
      await page.route('**/behaviour-sent*', (route) => {
        requests++
        return route.fulfill({ status: 204 })
      })
      await page.goto(adapter in rendered ? `${rendered[adapter]}/popconfirm.html` : `/behaviour.html?page=${adapter}-popconfirm`)
      await expect(button(page, 'Delete')).toBeVisible()
      if (adapter === 'svelte') await expect(page.locator('html[data-ready]')).toBeAttached()
      await button(page, trigger).evaluate((trigger) => {
        const counter = Object.assign(window, { submits: 0, closes: 0 })
        document.querySelector('form')!.addEventListener('submit', () => counter.submits++)
        // A close is the trigger going from expanded to not expanded: every adapter writes that on the trigger.
        new MutationObserver((records) => {
          records.forEach((record, at) => {
            const now = at + 1 < records.length ? records[at + 1]!.oldValue : trigger.getAttribute('aria-expanded')
            if (record.oldValue === 'true' && now === 'false') counter.closes++
          })
        }).observe(trigger, { attributes: true, attributeFilter: ['aria-expanded'], attributeOldValue: true })
      })
      await press(page, trigger)
      await expect(panel(page)).toBeVisible()
      return async () => {
        // Longer than the browser takes to start a request to its own server, so that one too many is seen.
        await page.waitForTimeout(150)
        const counted = await page.evaluate(() => ({ submits: (window as unknown as AskWindow).submits, closes: (window as unknown as AskWindow).closes }))
        return { ...counted, requests }
      }
    }
    const counts = (closes: number, sent: number) => ({ submits: sent, closes, requests: sent })

    /** Presses OK, and checks that the page was asked for the `count`th time and that OK is busy. */
    async function confirm(page: Page, count: number) {
      await press(page, 'OK')
      await expect(oks(page)).toHaveText(String(count))
      await expect(button(page, 'OK')).toHaveAttribute('aria-busy', 'true')
    }

    test(`${adapter} popconfirm: a busy OK takes no second press or Enter, and closes once when the promise fulfils`, async ({ page }) => {
      const sent = await openQuestion(page)
      await confirm(page, 1)
      await press(page, 'OK')
      await button(page, 'OK').focus()
      await page.keyboard.press('Enter')
      expect(await sent(), 'while busy').toEqual(counts(0, 0))
      await expect(oks(page)).toHaveText('1')
      await expect(panel(page)).toBeVisible()
      await answer(page, 'answerOk')
      await expect(panel(page)).toBeHidden()
      expect(await sent(), 'after the answer').toEqual(counts(1, sends))
      await expect(oks(page)).toHaveText('1')
    })

    test(`${adapter} popconfirm: after a rejection it stays open with the focus on OK, sends nothing, and a second OK that fulfils closes it once`, async ({ page }) => {
      const sent = await openQuestion(page)
      await confirm(page, 1)
      await answer(page, 'rejectOk')
      expect(await sent(), 'after the rejection').toEqual(counts(0, 0))
      await expect(panel(page)).toBeVisible()
      await expect(button(page, 'OK')).not.toHaveAttribute('aria-busy', 'true')
      await expect(button(page, 'Cancel')).toBeEnabled()
      await expect(button(page, 'OK')).toBeFocused()
      await confirm(page, 2)
      await answer(page, 'answerOk')
      await expect(panel(page)).toBeHidden()
      expect(await sent(), 'after the second OK').toEqual(counts(1, sends))
      await expect(oks(page)).toHaveText('2')
    })

    for (const way of ['Cancel', 'Escape'])
      test(`${adapter} popconfirm: after a rejection ${way} closes it and sends nothing`, async ({ page }) => {
        const sent = await openQuestion(page)
        await confirm(page, 1)
        await answer(page, 'rejectOk')
        await page.waitForTimeout(150)
        await expect(panel(page)).toBeVisible()
        if (way === 'Cancel') await press(page, 'Cancel')
        else {
          await panel(page).focus()
          await page.keyboard.press('Escape')
        }
        await expect(panel(page)).toBeHidden()
        expect(await sent()).toEqual(counts(1, 0))
        await expect(oks(page)).toHaveText('1')
      })

    for (const [late, how] of [['fulfils', 'answerOk'], ['rejects', 'rejectOk']] as const)
      test(`${adapter} popconfirm: a promise that ${late} after its panel was closed leaves the panel that was opened again alone`, async ({ page }) => {
        const sent = await openQuestion(page)
        await confirm(page, 1)
        await panel(page).focus()
        await page.keyboard.press('Escape')
        await page.waitForTimeout(150)
        // An adapter may keep its panel open while OK is busy: then there is no second panel that the late answer could reach.
        test.skip(await panel(page).isVisible(), 'Escape does not close the panel while OK is busy')
        await press(page, 'Delete')
        await expect(panel(page)).toBeVisible()
        await panel(page).focus()
        await answer(page, how)
        expect(await sent(), 'after the late answer').toEqual(counts(1, 0))
        await expect(panel(page)).toBeVisible()
        await expect(panel(page)).toBeFocused()
        await expect(oks(page)).toHaveText('1')
        // The panel that is open now still answers.
        await confirm(page, 2)
        await answer(page, 'answerOk')
        await expect(panel(page)).toBeHidden()
        expect(await sent(), 'after OK of the second panel').toEqual(counts(2, sends))
      })

    for (const [late, how] of [['fulfils', 'answerOk'], ['rejects', 'rejectOk']] as const)
      test(`${adapter} popconfirm: a promise that ${late} after its panel was closed does not end the wait of the panel that was opened again`, async ({ page }) => {
        const sent = await openQuestion(page)
        await confirm(page, 1)
        await panel(page).focus()
        await page.keyboard.press('Escape')
        await page.waitForTimeout(150)
        test.skip(await panel(page).isVisible(), 'Escape does not close the panel while OK is busy')
        await press(page, 'Delete')
        await expect(panel(page)).toBeVisible()
        // The second panel waits too. The oldest promise, the one of the first panel, is answered first.
        await confirm(page, 2)
        await panel(page).focus()
        await answer(page, how)
        expect(await sent(), 'after the late answer').toEqual(counts(1, 0))
        await expect(panel(page)).toBeVisible()
        await expect(panel(page)).toBeFocused()
        await expect(button(page, 'OK')).toHaveAttribute('aria-busy', 'true')
        await press(page, 'OK')
        await expect(oks(page)).toHaveText('2')
        await answer(page, 'answerOk')
        await expect(panel(page)).toBeHidden()
        expect(await sent(), 'after the answer of the second panel').toEqual(counts(2, sends))
      })

    // Contract: when it opens, the focus moves to OK, so Enter confirms; a destructive action starts on Cancel.
    for (const [kind, trigger, first] of [['plain', 'Delete', 'OK'], ['destructive', 'Remove', 'Cancel']] as const)
      test(`${adapter} popconfirm: opened with the keyboard, a ${kind} question starts with the focus on ${first}`, async ({ page }) => {
        await openQuestion(page, trigger)
        await panel(page).focus()
        await page.keyboard.press('Escape')
        await expect(panel(page)).toBeHidden()
        await button(page, trigger).focus()
        await page.keyboard.press('Enter')
        await expect(panel(page)).toBeVisible()
        await expect(button(page, first)).toBeFocused()
      })

    test(`${adapter} popconfirm: after a rejection a destructive question stays open with the focus back on Cancel, and OK can be pressed again`, async ({ page }) => {
      const sent = await openQuestion(page, 'Remove')
      await confirm(page, 1)
      await answer(page, 'rejectOk')
      await page.waitForTimeout(150)
      await expect(panel(page)).toBeVisible()
      await expect(button(page, 'OK')).not.toHaveAttribute('aria-busy', 'true')
      await expect(button(page, 'Cancel')).toBeFocused()
      await confirm(page, 2)
      await answer(page, 'answerOk')
      await expect(panel(page)).toBeHidden()
      expect((await sent()).closes).toBe(1)
    })

    // Contract: closed by a press outside while the promise is pending, the person has moved on, and the focus stays where it is.
    for (const [late, how] of [['fulfils', 'answerOk'], ['rejects', 'rejectOk']] as const)
      test(`${adapter} popconfirm: a press outside while OK is busy closes it, and the promise that ${late} later takes no focus and sends nothing`, async ({ page }) => {
        const sent = await openQuestion(page)
        await confirm(page, 1)
        const field = page.getByRole('textbox', { name: 'Title' })
        await field.click()
        await expect(panel(page)).toBeHidden()
        await expect(field).toBeFocused()
        await answer(page, how)
        expect(await sent()).toEqual(counts(1, 0))
        await expect(panel(page)).toBeHidden()
        await expect(field).toBeFocused()
        await expect(oks(page)).toHaveText('1')
      })
  })
}

// A Vue form with a required name, a required email (`type="email"`) and an optional phone. By default the browser checks the email first;
// with `novalidate` on the form only its rules speak. Either way a wrong value is not sent and the message is tied to its field.
for (const lang of ['en', 'vi'] as const)
  for (const native of ['on', 'off'] as const)
    test(`vue validation (${lang}, native ${native}): required fields say so, a wrong email is not sent and its message is tied to the field`, async ({ page }) => {
      let requests = 0
      await page.route('**/behaviour-sent*', (route) => {
        requests++
        return route.fulfill({ status: 204 })
      })
      await page.goto(`/behaviour.html?page=vue-validation&lang=${lang}&native=${native}`)
      const [name, email, phone] = ['Name', 'Email', 'Phone'].map((label) => page.getByRole('textbox', { name: label }))
      await expect(name!).toHaveAttribute('aria-required', 'true')
      await expect(email!).toHaveAttribute('aria-required', 'true')
      await expect(phone!).not.toHaveAttribute('aria-required')
      const count = (id: string) => page.getByTestId(id)
      const save = () => press(page, 'Save')

      await name!.fill('Ann')
      await email!.fill('ann@')
      await save()
      await expect(email!).toHaveAttribute('aria-invalid', 'true')
      await expect(email!).toHaveAccessibleDescription(lang === 'vi' ? 'Email không phải email hợp lệ' : 'Email is not a valid email')
      await expect(email!).toBeFocused()
      await expect(name!).not.toHaveAttribute('aria-invalid')
      // The browser stops the submit itself, before the form hears of it; with `novalidate` the form hears it and refuses.
      await expect(count('submits')).toHaveText(native === 'on' ? '0' : '1')
      await expect(count('failed')).toHaveText(native === 'on' ? '0' : '1')

      await email!.fill('')
      await save()
      await expect(email!).toHaveAccessibleDescription(lang === 'vi' ? 'Vui lòng nhập Email' : 'Please enter Email')
      await expect(count('finished')).toHaveText('0')
      await page.waitForTimeout(150)
      expect(requests, 'nothing was sent while the email was wrong').toBe(0)

      await email!.fill('ann@example.com')
      await save()
      await expect(count('finished')).toHaveText('1')
      await expect(email!).not.toHaveAttribute('aria-invalid')
      await page.waitForTimeout(150)
      expect(requests).toBe(1)
    })

// The server must not get the old pair while the fields show a refused one. The form is really sent, and the query of the request is read.
for (const adapter of ['html', 'html-build', 'alpine', 'svelte', 'blade', 'astro']) {
  test(`${adapter} time range: nothing of a refused pair is posted, and the pair is posted again once it is in order`, async ({ page }) => {
    const posted: Array<Array<[string, string]>> = []
    await page.route('**/behaviour-sent*', (route) => {
      posted.push([...new URL(route.request().url()).searchParams])
      return route.fulfill({ status: 204 })
    })
    await page.goto(adapter in rendered ? `${rendered[adapter]}/time-range.html` : `/behaviour.html?page=${adapter}-time-range`)
    const start = page.getByRole('combobox', { name: 'Start time' })
    const end = page.getByRole('combobox', { name: 'End time' })
    await expect(end).toHaveValue('17:30')

    await end.fill('07:00')
    await end.press('Enter')
    await expect(page.getByText('The end is before the start')).toBeVisible()
    await expect(start).toHaveValue('08:00')
    await expect(end).toHaveValue('07:00')
    await button(page, 'Save').click()
    await expect.poll(() => posted.length).toBe(1)
    expect(posted[0]).toEqual([['title', 'Shift']])

    await end.fill('18:00')
    await end.press('Enter')
    await button(page, 'Save').click()
    await expect.poll(() => posted.length).toBe(2)
    expect(posted[1]!.map(([, value]) => value)).toEqual(['Shift', '08:00', '18:00'])
  })
}
