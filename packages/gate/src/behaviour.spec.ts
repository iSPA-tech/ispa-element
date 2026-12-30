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
        await expect(panel(page), 'Escape closes the panel while OK is busy').toBeHidden()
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
        await expect(panel(page), 'Escape closes the panel while OK is busy').toBeHidden()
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

// The errors of a 422 answer at the fields of a Vue form. Only a browser refuses the focus to a field that is still disabled.
test.describe('vue: the errors of a server', () => {
  const cities = (page: Page, n: number) => page.getByRole('textbox', { name: `City ${n}` })
  /** Opens the page. Each request is answered with the next of `answers`: the errors of a 422, or 204 for none; `hold` is waited for first, one for all or one each. */
  async function openPage(page: Page, query: string, answers: Array<Record<string, string[]> | null>, hold?: Promise<void> | Array<Promise<void>>) {
    const bodies: unknown[] = []
    await page.route('**/behaviour-sent', async (route) => {
      bodies.push(route.request().postDataJSON())
      const errors = answers.shift()
      await (Array.isArray(hold) ? hold.shift() : hold)
      await route.fulfill(errors ? { status: 422, json: { message: 'The given data was invalid.', errors } } : { status: 204 })
    })
    await page.goto(`/behaviour.html?page=vue-server-errors${query}`)
    if (query.includes('modal')) await page.getByRole('button', { name: 'Open', exact: true }).click()
    await expect(page.getByRole('textbox', { name: 'Title' })).toBeVisible()
    return bodies
  }

  test('a 422 marks its fields, focuses the first of the page and keeps the values; the next save is sent', async ({ page }) => {
    const bodies = await openPage(page, '', [{ 'rows.1.city': ['No such city', 'Check the map'], 'rows.0.city': ['Closed'], budget: ['No money'] }, null])
    await press(page, 'Save')
    await expect(cities(page, 1)).toBeFocused()
    await expect(cities(page, 1)).toHaveAttribute('aria-invalid', 'true')
    await expect(cities(page, 1)).toHaveAccessibleDescription('Closed')
    await expect(cities(page, 2)).toHaveAccessibleDescription('No such city Check the map')
    await expect(cities(page, 2)).toHaveValue('Atlantis')
    await expect(page.getByTestId('other')).toHaveText('No money')
    if (process.env.GATE_SHOTS) await page.screenshot({ path: `${process.env.GATE_SHOTS}/server-errors.png` })
    await cities(page, 1).pressSequentially('!')
    await expect(cities(page, 1)).not.toHaveAttribute('aria-invalid')
    await expect(cities(page, 2)).toHaveAttribute('aria-invalid', 'true')
    // The second city is as it was, and the server may accept it now.
    await press(page, 'Save')
    await expect(page.getByTestId('saved')).toHaveText('1')
    await expect(cities(page, 2)).not.toHaveAttribute('aria-invalid')
    expect(bodies).toEqual([{ title: 'Dune', rows: [{ city: 'Hue' }, { city: 'Atlantis' }] }, { title: 'Dune', rows: [{ city: 'Hue!' }, { city: 'Atlantis' }] }])
  })

  test('with the error summary the heading takes the focus and a link leads to its field', async ({ page }) => {
    await openPage(page, '&summary', [{ 'rows.1.city': ['No such city'], title: ['Taken'] }])
    await press(page, 'Save')
    await expect(page.getByRole('heading', { name: 'Please fix these fields' })).toBeFocused()
    await expect(page.locator('[data-part="summary"] li')).toHaveText(['Title: Taken', 'City 2: No such city'])
    if (process.env.GATE_SHOTS) await page.screenshot({ path: `${process.env.GATE_SHOTS}/server-errors-summary.png` })
    await page.getByRole('link', { name: 'City 2' }).click()
    await expect(cities(page, 2)).toBeFocused()
  })

  test('an answer that comes after an edit and a removed row is shown where it is still true, and leaves the focus', async ({ page }) => {
    let answer!: () => void
    await openPage(page, '&open', [{ title: ['Taken'], 'rows.0.city': ['Closed'], 'rows.1.city': ['No such city'] }], new Promise((resolve) => (answer = resolve)))
    await press(page, 'Save')
    await press(page, 'Remove first row')
    const title = page.getByRole('textbox', { name: 'Title' })
    await title.fill('Dune 2')
    answer()
    await expect(page.getByTestId('other')).toHaveText('(stale title) (stale rows.0.city)')
    await expect(cities(page, 2)).toHaveAccessibleDescription('No such city')
    await expect(title).toBeFocused()
    await expect(title).not.toHaveAttribute('aria-invalid')
  })

  /** Promises that the test keeps until it calls the function of the same place. */
  const holds = (n: number) => {
    const release: Array<() => void> = []
    return { release, promises: Array.from({ length: n }, () => new Promise<void>((resolve) => release.push(resolve))) }
  }
  const title = (page: Page) => page.getByRole('textbox', { name: 'Title' })

  test('two answers that arrive in the reverse order: the older one is not shown', async ({ page }) => {
    const { release, promises } = holds(2)
    const bodies = await openPage(page, '&open', [{ title: ['old'], 'rows.0.city': ['old'] }, { title: ['new'] }], promises)
    await press(page, 'Save')
    await expect.poll(() => bodies.length).toBe(1)
    await title(page).fill('Dune 2')
    await press(page, 'Save')
    await expect.poll(() => bodies.length).toBe(2)
    release[1]!()
    await expect(title(page)).toHaveAccessibleDescription('new')
    await expect(title(page)).toBeFocused()
    release[0]!()
    await expect(page.getByTestId('other')).toHaveText('(stale title) (stale rows.0.city)')
    await expect(title(page)).toHaveAccessibleDescription('new')
    await expect(cities(page, 1)).not.toHaveAttribute('aria-invalid')
  })

  test('a reset, and a newer submit that a rule refuses, make the answer too late', async ({ page }) => {
    const { release, promises } = holds(2)
    const bodies = await openPage(page, '&open', [{ title: ['old'] }, { 'rows.0.city': ['old'] }], promises)
    await press(page, 'Save')
    await expect.poll(() => bodies.length).toBe(1)
    // With the keyboard: Safari gives a button no focus when it is clicked.
    await page.getByRole('button', { name: 'Reset' }).press('Enter')
    release[0]!()
    await expect(page.getByTestId('other')).toHaveText('(stale title)')
    await expect(page.getByRole('button', { name: 'Reset' })).toBeFocused()
    await expect(title(page)).not.toHaveAttribute('aria-invalid')
    await press(page, 'Save')
    await expect.poll(() => bodies.length).toBe(2)
    await title(page).fill('')
    await press(page, 'Save')
    await expect(title(page)).toHaveAccessibleDescription('Please enter Title')
    await expect(title(page)).toBeFocused()
    release[1]!()
    await expect(page.getByTestId('other')).toHaveText('(stale rows.0.city)')
    await expect(cities(page, 1)).not.toHaveAttribute('aria-invalid')
    expect(bodies).toHaveLength(2)
  })

  for (const query of ['', '&index'])
    test(`an error never stands at another row with the same value${query && ', also when the rows are keyed by their index'}`, async ({ page }) => {
      await openPage(page, query, [{ 'rows.0.city': ['Closed'] }])
      await cities(page, 2).fill('Hue')
      await press(page, 'Save')
      await expect(cities(page, 1)).toHaveAccessibleDescription('Closed')
      await press(page, 'Turn the rows round')
      await expect(page.getByRole('textbox', { name: /City/ }).first()).toHaveAccessibleName('City 2')
      await expect(cities(page, 2)).not.toHaveAttribute('aria-invalid')
      if (query) await expect(cities(page, 1)).not.toHaveAttribute('aria-invalid')
      else await expect(cities(page, 1)).toHaveAccessibleDescription('Closed')
      await press(page, 'Remove first row')
      await expect(cities(page, 2)).toHaveCount(0)
      await expect(cities(page, 1)).toBeVisible()
      if (query) await expect(cities(page, 1)).not.toHaveAttribute('aria-invalid')
      else await expect(cities(page, 1)).toHaveAccessibleDescription('Closed')
    })

  for (const query of ['&modal&open', '&modal&open&destroy'])
    test(`a modal that closes while the page waits${query.includes('destroy') ? ' and removes the form' : ''}: the answer takes no focus, and stands only at the form that sent it`, async ({ page }) => {
      const { release, promises } = holds(1)
      const bodies = await openPage(page, query, [{ title: ['Taken'] }], promises)
      await press(page, 'Save')
      await expect.poll(() => bodies.length).toBe(1)
      const gone = page.waitForResponse('**/behaviour-sent')
      await page.keyboard.press('Escape')
      await expect(title(page)).toBeHidden()
      const open = page.getByRole('button', { name: 'Open', exact: true })
      await expect(open).toBeFocused()
      // The person opens it again before the answer when the form was removed: the new form did not send it.
      if (query.includes('destroy')) {
        await open.click()
        await title(page).focus()
      }
      release[0]!()
      await gone
      if (query.includes('destroy')) {
        await expect(page.getByTestId('other')).toHaveText('(stale title)')
        await expect(title(page)).toBeFocused()
        await expect(title(page)).not.toHaveAttribute('aria-invalid')
      } else {
        await expect(page.locator('#book_title')).toHaveAttribute('aria-invalid', 'true')
        await expect(open).toBeFocused()
        await open.click()
        await expect(title(page)).toHaveAccessibleDescription('Taken')
        await title(page).fill('Dune 2')
        await expect(title(page)).not.toHaveAttribute('aria-invalid')
      }
    })
})

test.describe('vue: an edit dialog that keeps its form', () => {
  // The same title in both records, so the value alone does not tell them apart.
  for (const query of ['&id', '&reset', '&id&reset'])
    test(`the late answer to record 1 is not shown at record 2: ${query}`, async ({ page }) => {
      let answer!: () => void
      const hold = new Promise<void>((resolve) => (answer = resolve))
      let requests = 0
      await page.route('**/behaviour-sent', async (route) => {
        requests++
        await hold
        await route.fulfill({ status: 422, json: { errors: { title: ['about record 1'], 'rows.0.city': ['about record 1'] } } })
      })
      await page.goto(`/behaviour.html?page=vue-server-errors&modal&open${query}`)
      const title = page.getByRole('textbox', { name: 'Title' })
      await page.getByRole('button', { name: 'Open', exact: true }).click()
      await page.getByRole('button', { name: 'Save' }).click()
      await expect.poll(() => requests).toBe(1)
      await page.keyboard.press('Escape')
      await expect(title).toBeHidden()
      await page.getByRole('button', { name: 'Record 2' }).click()
      const city = page.getByRole('textbox', { name: 'City 3' })
      await city.focus()
      answer()
      await expect(page.getByTestId('other')).toHaveText('(stale title) (stale rows.0.city)')
      await expect(title).toHaveValue('Dune')
      await expect(title).not.toHaveAttribute('aria-invalid')
      await expect(city).not.toHaveAttribute('aria-invalid')
      await expect(city).toBeFocused()
    })
})

test.describe('vue: a refused submit with a panel that KeepAlive holds back', () => {
  for (const last of ['First', 'Second'])
    test(`focuses the field of the panel on the page: ${last}`, async ({ page }) => {
      await page.goto('/behaviour.html?page=vue-kept-panels')
      for (const name of ['Second', 'First', last]) {
        await page.getByRole('button', { name: `Show ${name}` }).click()
        await expect(page.getByRole('textbox', { name })).toBeVisible()
      }
      await page.getByRole('button', { name: 'Save' }).click()
      await expect(page.getByRole('textbox', { name: last })).toBeFocused()
      await expect(page.getByRole('textbox', { name: last })).toHaveAccessibleDescription(`Please enter ${last}`)
    })
})

// VALIDATE-2: a submit that overlaps other validations. Every check of the page waits for the test, so the order of the answers is exact.
test.describe('vue: a submit that overlaps other validations', () => {
  type Values = Record<string, string>
  type Field = 'title' | 'note'
  type Overlap = {
    model: Values
    events: Array<[string, unknown]>
    times: { events: number[]; checks: number[] }
    checks: Record<Field, Array<{ value: string; answer: (error?: string) => void }>>
    form: () => { validate: (names?: string[]) => Promise<Values>; resetFields: (names?: string[]) => void }
    unmount: () => void
  }
  type OverlapWindow = Window & { overlap: Overlap; outcomes: Array<Promise<unknown>>; timer: number }
  const VALUES = { title: 'a', note: 'b', memo: 'm' }
  const refused = (values: Values, ...fields: Array<[Field, string]>) =>
    ['finishFailed', { values, errorFields: fields.map(([name, error]) => ({ name: [name], errors: [error], warnings: [] })), outOfDate: false }]

  async function open(page: Page, query = '') {
    const complaints: string[] = []
    page.on('console', (message) => void (['error', 'warning'].includes(message.type()) && complaints.push(message.text())))
    await page.goto(`/behaviour.html?page=vue-overlap${query}`)
    const box = (label: string) => page.getByRole('textbox', { name: label })
    await expect(box('Title')).toBeVisible()
    await page.evaluate(() => void ((window as unknown as OverlapWindow).outcomes = []))
    const events = async () => {
      // Longer than a chain of promises and a render take, so that one too many is seen.
      await page.waitForTimeout(50)
      return page.evaluate(() => (window as unknown as OverlapWindow).overlap.events)
    }
    const values = (field: Field) => page.evaluate((f) => (window as unknown as OverlapWindow).overlap.checks[f].map((check) => check.value), field)
    return {
      complaints, events, values,
      title: box('Title'),
      note: box('Note'),
      memo: box('Memo'),
      /** Enter in the note: a submit without a blur. */
      submit: () => box('Note').press('Enter'),
      /** Answers check number `index` of a field, which has to have started. */
      async answer(field: Field, index: number, error?: string) {
        await expect.poll(async () => (await values(field)).length).toBeGreaterThan(index)
        await page.evaluate(([f, i, e]) => (window as unknown as OverlapWindow).overlap.checks[f].at(i)!.answer(e), [field, index, error] as const)
      },
      /** Answers the newest check of both slow fields. */
      async answerNewest(titleError?: string) {
        await this.answer('title', -1, titleError)
        await this.answer('note', -1)
      },
      validate: (names?: string[]) =>
        page.evaluate((list) => {
          const w = window as unknown as OverlapWindow
          w.outcomes.push(w.overlap.form().validate(list).then((resolved) => ({ resolved }), (rejected) => ({ rejected })))
        }, names),
      reset: (names?: string[]) => page.evaluate((list) => (window as unknown as OverlapWindow).overlap.form().resetFields(list), names),
      /** How many fields show that they are being checked. */
      busy: () => page.locator('[data-status="validating"]').count(),
      outcomes: () => page.evaluate(async () => JSON.parse(JSON.stringify(await Promise.all((window as unknown as OverlapWindow).outcomes)))),
      set: (change: Values) => page.evaluate((c) => void Object.assign((window as unknown as OverlapWindow).overlap.model, c), change),
      async shows(field: Field, message?: string) {
        const control = box(field === 'title' ? 'Title' : 'Note')
        if (!message) return expect(control).not.toHaveAttribute('aria-invalid')
        await expect(control).toHaveAttribute('aria-invalid', 'true')
        await expect(control).toHaveAccessibleDescription(message)
      },
    }
  }

  test('1. fields that answer at different times: one finish, after the last one', async ({ page }) => {
    const f = await open(page)
    await f.submit()
    await f.answer('note', 0)
    expect(await f.events(), 'the title has not answered').toEqual([])
    await f.answer('title', 0)
    expect(await f.events()).toEqual([['finish', VALUES]])
    await f.shows('title')
    await f.shows('note')
  })

  test('1. fields that answer at different times, both refused: one finishFailed with both, in the order of the form', async ({ page }) => {
    const f = await open(page)
    await f.submit()
    await f.answer('note', 0, 'Bad note')
    await f.shows('note', 'Bad note')
    expect(await f.events(), 'the title has not answered').toEqual([])
    await f.answer('title', 0, 'Bad title')
    expect(await f.events()).toEqual([refused(VALUES, ['title', 'Bad title'], ['note', 'Bad note'])])
    await f.shows('title', 'Bad title')
    await expect(f.title).toBeFocused()
  })

  test('2. a submit while a validate() waits: one finish, and the older call is out of date', async ({ page }) => {
    const f = await open(page)
    await f.validate()
    await f.submit()
    for (const field of ['title', 'note'] as const) await f.answer(field, 0)
    expect(await f.events(), 'only the older run has answered').toEqual([])
    for (const field of ['title', 'note'] as const) await f.answer(field, 1)
    expect(await f.events()).toEqual([['finish', VALUES]])
    expect(await f.outcomes()).toEqual([{ rejected: { values: VALUES, errorFields: [], outOfDate: true } }])
  })

  test('2. a press on Save while the blur check of the field waits: the submit answers, refused', async ({ page }) => {
    const f = await open(page)
    await f.title.fill('taken')
    await press(page, 'Save')
    await f.answer('title', 1, 'Taken')
    await f.answer('note', 0)
    expect(await f.events()).toEqual([refused({ ...VALUES, title: 'taken' }, ['title', 'Taken'])])
    // The check of the blur is the older one.
    await f.answer('title', 0)
    expect(await f.events()).toHaveLength(1)
    await f.shows('title', 'Taken')
  })

  for (const [result, error] of [['passes', undefined], ['is refused', 'Taken']] as const)
    test(`3. one field is validated again during a submit and ${result}: one event, with the newer result of that field`, async ({ page }) => {
      const f = await open(page)
      await f.submit()
      await f.validate(['title'])
      // The older check of the title says the opposite.
      await f.answer('title', 0, error ? undefined : 'Taken')
      await f.answer('note', 0)
      expect(await f.events(), 'the newer check has not answered').toEqual([])
      await f.answer('title', 1, error)
      expect(await f.events()).toEqual([error ? refused(VALUES, ['title', error]) : ['finish', VALUES]])
      await f.shows('title', error)
      await f.shows('note')
      expect(await f.outcomes()).toEqual([
        error ? { rejected: { values: { title: 'a' }, errorFields: [{ name: ['title'], errors: [error], warnings: [] }], outOfDate: false } } : { resolved: { title: 'a' } },
      ])
    })

  // The owner decided on 2026-12-28 that `finish` never leaves out a value that changed during the submit: every field is checked again.
  // Before, the tests under 4, 5, 9 and "checks on every key" expected the values of the first check.
  test('4. a value typed while the submit waits: it is checked too, then one finish with it', async ({ page }) => {
    const f = await open(page)
    await f.submit()
    await f.title.fill('typed')
    await f.answer('title', 0)
    await f.answer('note', 0)
    expect(await f.events(), 'the new value has not been answered').toEqual([])
    await f.answerNewest()
    expect(await f.values('title')).toEqual(['a', 'typed'])
    expect(await f.events()).toEqual([['finish', { ...VALUES, title: 'typed' }]])
    await expect(f.title).toHaveValue('typed')
  })

  test('4. a value typed while the submit waits: the refusal of the old one is no event, that of the new one is', async ({ page }) => {
    const f = await open(page)
    await f.submit()
    await f.title.fill('typed')
    await f.answer('title', 0, 'Old')
    await f.answer('note', 0)
    expect(await f.events()).toEqual([])
    await f.answerNewest('Taken')
    expect(await f.events()).toEqual([refused({ ...VALUES, title: 'typed' }, ['title', 'Taken'])])
    await f.shows('title', 'Taken')
  })

  test('5. a field that is left during a submit is checked once more, and the submit answers once', async ({ page }) => {
    const f = await open(page)
    await f.submit()
    await f.title.focus()
    await f.answer('title', 0)
    await f.answer('note', 0)
    expect(await f.events()).toEqual([['finish', VALUES]])
    await f.answer('note', 1)
    expect(await f.events()).toHaveLength(1)
    await f.shows('note')
  })

  test('5. a field that is emptied and left during a submit: the field shows it, and the submit is refused for it', async ({ page }) => {
    const f = await open(page)
    await f.submit()
    await f.title.fill('')
    await f.memo.focus()
    await f.answer('title', 1)
    await f.shows('title', 'Needed')
    await f.answer('title', 0)
    await f.answer('note', 0)
    expect(await f.events()).toEqual([])
    await f.answerNewest()
    expect(await f.events()).toEqual([refused({ ...VALUES, title: '' }, ['title', 'Needed'])])
    await f.shows('title', 'Needed')
  })

  test('5. a blur that runs only some of the rules does not hide what the submit found', async ({ page }) => {
    const f = await open(page, '&split')
    await f.submit()
    await f.title.focus()
    await f.memo.focus()
    const checks = (await f.values('title')).length
    for (let i = 0; i < checks; i++) await f.answer('title', i, 'Taken')
    await f.answer('note', 0)
    expect(await f.events()).toEqual([refused(VALUES, ['title', 'Taken'])])
    await f.shows('title', 'Taken')
  })

  test('5. a change that runs only some of the rules during a submit: one event, and the field shows every rule', async ({ page }) => {
    const f = await open(page, '&split')
    await f.submit()
    await f.title.fill('')
    await f.answer('title', 1)
    await f.shows('title', 'Needed')
    await f.answer('title', 0)
    await f.answer('note', 0)
    expect(await f.events()).toEqual([])
    await f.answerNewest()
    expect(await f.events()).toEqual([refused({ ...VALUES, title: '' }, ['title', 'Needed'])])
  })

  for (const order of [[0, 1], [1, 0]])
    test(`6. two submits, the ${order[0] ? 'second' : 'first'} answers first: one finish with the values of the second`, async ({ page }) => {
      const f = await open(page)
      await f.submit()
      await f.set({ title: 'second' })
      await f.submit()
      for (const i of order) for (const field of ['title', 'note'] as const) await f.answer(field, i)
      expect(await f.values('title')).toEqual(['a', 'second'])
      expect(await f.events()).toEqual([['finish', { ...VALUES, title: 'second' }]])
    })

  test('6. two submits, the first would pass and the second is refused: one finishFailed', async ({ page }) => {
    const f = await open(page)
    await f.submit()
    await f.submit()
    for (const field of ['title', 'note'] as const) await f.answer(field, 0)
    expect(await f.events()).toEqual([])
    await f.answer('title', 1, 'Taken')
    await f.answer('note', 1)
    expect(await f.events()).toEqual([refused(VALUES, ['title', 'Taken'])])
    await f.shows('title', 'Taken')
  })

  // The owner decided on 2026-12-28 that a reset ends the submit that waits; before, this test expected one event with the values that were sent.
  for (const error of [undefined, 'Taken'])
    test(`7. a reset before the answer${error ? ', refused' : ''}: no event, and the form stays clean and not busy`, async ({ page }) => {
      const f = await open(page)
      await f.set({ title: 'sent', memo: 'sent too' })
      await f.submit()
      expect(await f.busy()).toBe(2)
      await f.reset()
      await expect(f.title).toHaveValue('a')
      expect(await f.busy()).toBe(0)
      await f.answer('title', 0, error)
      await f.answer('note', 0, error)
      expect(await f.events()).toEqual([])
      await f.shows('title')
      await f.shows('note')
      expect(await f.busy()).toBe(0)
      await expect(f.memo).toHaveValue('m')
      await expect(f.note, 'the focus stays where the person left it').toBeFocused()
      expect(f.complaints).toEqual([])
    })

  test('7. a reset of one field ends the submit, and the other field does not stay busy', async ({ page }) => {
    const f = await open(page)
    await f.submit()
    await f.reset(['title'])
    expect(await f.busy()).toBe(0)
    for (const field of ['title', 'note'] as const) await f.answer(field, 0, 'Taken')
    expect(await f.events()).toEqual([])
    await f.shows('title')
    await f.shows('note')
  })

  test('7. a submit after a reset is answered once, by its own checks', async ({ page }) => {
    const f = await open(page)
    await f.submit()
    await f.reset()
    await f.title.fill('second')
    await f.submit()
    const own = (await f.values('title')).length - 1
    await f.answer('title', 0, 'Taken')
    await f.answer('note', 0, 'Taken')
    expect(await f.events()).toEqual([])
    await f.answer('title', own)
    await f.answer('note', (await f.values('note')).length - 1)
    expect(await f.events()).toEqual([['finish', { ...VALUES, title: 'second' }]])
    await f.shows('title')
    expect(await f.busy()).toBe(0)
  })

  for (const error of [undefined, 'Taken'])
    test(`7. the form is gone before the answer${error ? ', refused' : ''}: no event, no error, the focus stays`, async ({ page }) => {
      const f = await open(page)
      await f.submit()
      await page.evaluate(() => (window as unknown as OverlapWindow).overlap.unmount())
      await expect(f.title).toHaveCount(0)
      await button(page, 'Elsewhere').focus()
      await f.answer('title', 0, error)
      await f.answer('note', 0)
      expect(await f.events()).toEqual([])
      expect(f.complaints).toEqual([])
      await expect(button(page, 'Elsewhere')).toBeFocused()
    })

  test('8. an older check that answers after the newer one changes neither the event nor the field', async ({ page }) => {
    const f = await open(page)
    await f.submit()
    await f.validate()
    await f.answer('title', 1)
    await f.answer('note', 1)
    await f.answer('title', 0, 'Taken')
    await f.answer('note', 0, 'Taken')
    expect(await f.events()).toEqual([['finish', VALUES]])
    await f.shows('title')
    await f.shows('note')
    expect(await f.outcomes()).toEqual([{ resolved: VALUES }])
  })

  test('9. a page that writes the model while the submit waits: what it wrote is checked and refused', async ({ page }) => {
    const f = await open(page)
    await f.submit()
    await f.set({ title: '', note: '', memo: 'later' })
    await f.answer('title', 0)
    await f.answer('note', 0)
    expect(await f.events()).toEqual([])
    // Before the refusal: it moves the focus, and the note is then left and checked once more.
    expect([await f.values('title'), await f.values('note')]).toEqual([['a', ''], ['b', '']])
    await f.answerNewest()
    expect(await f.events()).toEqual([refused({ title: '', note: '', memo: 'later' }, ['title', 'Needed'], ['note', 'Needed'])])
  })

  test('9. a value written after one field was validated again: it is checked too before finish', async ({ page }) => {
    const f = await open(page)
    await f.submit()
    await f.set({ title: 'checked again', note: 'checked with it' })
    // The other field changed too, so the submit checks it again: its old value never stood beside the new title.
    await f.validate(['title'])
    await f.set({ title: 'written last' })
    for (const i of [0, 1]) await f.answer('title', i)
    await f.answer('note', 0)
    expect(await f.events()).toEqual([])
    await f.answer('note', 1)
    expect(await f.events()).toEqual([])
    await f.answerNewest()
    expect(await f.values('title')).toEqual(['a', 'checked again', 'written last'])
    expect(await f.values('note')).toEqual(['b', 'checked with it', 'checked with it'])
    expect(await f.events()).toEqual([['finish', { ...VALUES, title: 'written last', note: 'checked with it' }]])
  })

  /** Answers every check after the first of each field. The note has one more than the title: the focus leaves it for Password. */
  const answerRest = async (f: Awaited<ReturnType<typeof open>>) => {
    for (const field of ['title', 'note'] as const) for (let i = 1; i < (await f.values(field)).length; i++) await f.answer(field, i)
  }

  for (const [password, answer] of [['y', 'finish'], ['weak', 'finishFailed']] as const)
    test(`9. two fields that depend on each other are typed again and one is validated: ${answer} has the pair the rules judged`, async ({ page }) => {
      const f = await open(page, '&pair')
      await f.submit()
      await page.getByRole('textbox', { name: 'Password' }).fill(password)
      await page.getByRole('textbox', { name: 'Confirm' }).fill(password)
      await f.validate(['confirm'])
      await f.answer('title', 0)
      await f.answer('note', 0)
      expect(await f.events(), 'title and note are checked again as well').toEqual([])
      await answerRest(f)
      const values = { ...VALUES, password, confirm: password }
      expect(await f.events()).toEqual([
        answer === 'finish' ? ['finish', values] : ['finishFailed', { values, errorFields: [{ name: ['password'], errors: ['Too weak'], warnings: [] }], outOfDate: false }],
      ])
      expect(await f.outcomes()).toEqual([{ resolved: { confirm: password } }])
      expect(f.complaints).toEqual([])
    })

  test('9. two fields that depend on each other, only one is typed again and validated: the rule of the other refuses the new pair', async ({ page }) => {
    const f = await open(page, '&pair')
    await f.submit()
    await page.getByRole('textbox', { name: 'Password' }).fill('y')
    await f.validate(['password'])
    await f.answer('title', 0)
    await f.answer('note', 0)
    expect(await f.events(), 'title and note are checked again as well').toEqual([])
    await answerRest(f)
    expect(await f.values('title')).toEqual(['a', 'a'])
    expect(await f.events()).toEqual([
      ['finishFailed', { values: { ...VALUES, password: 'y', confirm: 'x' }, errorFields: [{ name: ['confirm'], errors: ['Differs'], warnings: [] }], outOfDate: false }],
    ])
    expect(await f.outcomes()).toEqual([{ resolved: { password: 'y' } }])
    expect(await f.busy()).toBe(0)
    expect(f.complaints).toEqual([])
  })

  test('9. a rule writes another field after a while and does not validate it: that field is judged again and refused', async ({ page }) => {
    const f = await open(page, '&pair&writes')
    await f.submit()
    for (const i of [0, 1]) for (const field of ['title', 'note'] as const) await f.answer(field, i)
    await expect.poll(f.events).toEqual([
      ['finishFailed', { values: { ...VALUES, password: 'weak', confirm: 'x' }, errorFields: [{ name: ['password'], errors: ['Too weak'], warnings: [] }], outOfDate: false }],
    ])
    // The focus goes to the password, so the note is left and checked once more.
    await f.answer('note', 2)
    expect(await f.events()).toHaveLength(1)
    expect(await f.busy()).toBe(0)
  })

  test('9. two rules that validate each other for ever, each after a while: the submit ends once, nothing stays busy, and the next one is answered', async ({ page }) => {
    const f = await open(page, '&pair&loop')
    await f.submit()
    for (const field of ['title', 'note'] as const) await f.answer(field, 0)
    const ended = ['finishFailed', { values: { ...VALUES, password: 'x', confirm: 'x' }, errorFields: [], outOfDate: true }]
    await expect.poll(f.events).toEqual([ended])
    expect(await f.busy()).toBe(0)
    await f.submit()
    for (const field of ['title', 'note'] as const) await f.answer(field, 1)
    await expect.poll(f.events).toEqual([ended, ended])
    expect(await f.busy()).toBe(0)
  })

  test('10. submits, validations, a blur and a change in a row: every submit is answered once', async ({ page }) => {
    const f = await open(page)
    await f.submit()
    await f.validate(['note'])
    await f.title.focus()
    await f.title.fill('c')
    await f.submit()
    await f.validate()
    const all = async () => {
      for (const field of ['note', 'title'] as const) for (let i = (await f.values(field)).length - 1; i >= 0; i--) await f.answer(field, i)
    }
    await all()
    const first = ['finish', { ...VALUES, title: 'c' }]
    expect(await f.events(), 'the second submit speaks for both').toEqual([first])
    // The next ones start from a form that has answered.
    await f.submit()
    await all()
    expect(await f.events()).toEqual([first, first])
    await f.validate()
    await all()
    expect(await f.events(), 'validate() without a submit').toEqual([first, first])
  })

  // How long a submit waits. The checks of these pages answer by themselves after 200 ms.
  const wait = (page: Page) =>
    page.evaluate(() => {
      const { times, events, checks } = (window as unknown as OverlapWindow).overlap
      return { count: events.length, fromSubmit: times.events[0]! - times.checks[0]!, fromLastCheck: times.events[0]! - times.checks.at(-1)!, checks: checks.title.length }
    })

  test('wait: a person who goes on typing holds the submit back until a round of checks finds nothing new', async ({ page }, info) => {
    const f = await open(page, '&split&delay=200')
    await f.submit()
    await f.title.pressSequentially('0123456789012345678901234', { delay: 40 })
    await expect.poll(f.events).toHaveLength(1)
    const measured = await wait(page)
    info.annotations.push({ type: 'measured', description: JSON.stringify(measured) })
    const title = await f.title.inputValue()
    expect(title).toHaveLength(26)
    expect(await f.events()).toEqual([['finish', { ...VALUES, title }]])
    expect((await f.values('title')).at(-1)).toBe(title)
    expect(measured.checks, 'the keys did start checks').toBeGreaterThan(20)
    expect(measured.fromLastCheck).toBeGreaterThanOrEqual(195)
    expect(measured.fromLastCheck, 'one round after the last key').toBeLessThan(600)
  })

  for (const names of [undefined, ['title']])
    test(`wait: a page that calls validate(${names ? "['title']" : ''}) faster than the check answers holds the submit back until it stops`, async ({ page }, info) => {
      const f = await open(page, '&delay=200')
      await f.submit()
      await page.evaluate((list) => {
        const w = window as unknown as OverlapWindow
        w.timer = window.setInterval(() => void w.overlap.form().validate(list).catch(() => {}), 50)
      }, names)
      await page.waitForTimeout(1500)
      expect(await f.events(), 'after a second and a half').toEqual([])
      await page.evaluate(() => clearInterval((window as unknown as OverlapWindow).timer))
      await expect.poll(f.events).toEqual([['finish', VALUES]])
      const measured = await wait(page)
      info.annotations.push({ type: 'measured', description: JSON.stringify(measured) })
      expect(measured.fromSubmit).toBeGreaterThan(1500)
      expect(measured.fromLastCheck).toBeGreaterThanOrEqual(195)
    })

  test('wait: a check that never answers holds the submit back, until the next submit is answered', async ({ page }) => {
    const f = await open(page)
    await f.submit()
    await f.answer('note', 0)
    await page.waitForTimeout(1500)
    expect(await f.events()).toEqual([])
    await f.submit()
    await f.answer('title', 1)
    await f.answer('note', 1)
    expect(await f.events()).toEqual([['finish', VALUES]])
  })

  test('wait: an older check that never answers does not hold back a submit whose newest checks have answered', async ({ page }) => {
    const f = await open(page)
    await f.submit()
    await f.validate(['title'])
    await f.answer('note', 0)
    await f.answer('title', 1)
    expect(await f.events()).toEqual([['finish', VALUES]])
  })

  // `submitTimeout`, an internal prop that is not public API: the whole submit has this long, whatever is validated in between.
  const timedOut = (values: Values, ...fields: Array<[Field, string]>) => {
    const [name, info] = refused(values, ...fields) as [string, object]
    return [name, { ...info, reason: 'timeout' }]
  }

  test('timeout: a check that never answers ends in one finishFailed with the reason; the late answer changes nothing', async ({ page }) => {
    const f = await open(page, '&timeout=400')
    await f.submit()
    await f.answer('note', 0, 'Bad note')
    expect(await f.events(), 'before the time is up').toEqual([])
    await expect.poll(f.events).toEqual([timedOut(VALUES, ['note', 'Bad note'])])
    expect(await f.busy()).toBe(0)
    await expect(f.note).toBeFocused()
    await f.answer('title', 0, 'Taken')
    expect(await f.events()).toHaveLength(1)
    await f.shows('title')
    await f.shows('note', 'Bad note')
    expect(await f.busy()).toBe(0)
    expect(f.complaints).toEqual([])
  })

  test('timeout: a page that keeps calling validate() does not move the end', async ({ page }) => {
    const f = await open(page, '&delay=200&timeout=600')
    await f.submit()
    await page.evaluate(() => {
      const w = window as unknown as OverlapWindow
      w.timer = window.setInterval(() => void w.overlap.form().validate().catch(() => {}), 50)
    })
    await expect.poll(f.events).toEqual([timedOut(VALUES)])
    const measured = await wait(page)
    expect(measured.fromSubmit).toBeGreaterThanOrEqual(595)
    expect(measured.fromSubmit).toBeLessThan(1100)
    await page.evaluate(() => clearInterval((window as unknown as OverlapWindow).timer))
    await page.waitForTimeout(400)
    expect(await f.events()).toHaveLength(1)
    expect(await f.busy()).toBe(0)
  })

  for (const end of ['reset', 'unmount', 'answer'] as const)
    test(`timeout: no event for the time after ${end === 'answer' ? 'an answer' : `a ${end}`}`, async ({ page }) => {
      const f = await open(page, '&timeout=500')
      await f.submit()
      if (end === 'reset') await f.reset()
      else if (end === 'unmount') await page.evaluate(() => (window as unknown as OverlapWindow).overlap.unmount())
      else for (const field of ['title', 'note'] as const) await f.answer(field, 0)
      await page.waitForTimeout(800)
      expect(await f.events()).toEqual(end === 'answer' ? [['finish', VALUES]] : [])
      expect(await f.busy()).toBe(0)
      expect(f.complaints).toEqual([])
    })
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
    // Not even the rest of the form: the person would take the pair for saved.
    await button(page, 'Save').click()
    await page.waitForTimeout(150)
    expect(posted).toEqual([])

    await end.fill('18:00')
    await end.press('Enter')
    await button(page, 'Save').click()
    await expect.poll(() => posted.length).toBe(1)
    expect(posted[0]!.map(([, value]) => value)).toEqual(['Shift', '08:00', '18:00'])
  })
}

// A date that somebody typed and the picker cannot accept: the old value must not be sent in its place. The form is really sent, by IForm through
// `finish` and by the browser, and what the request holds is read.
test.describe('vue: typed text that a picker cannot accept', () => {
  type Typed = { failed: () => Array<{ errorFields: unknown[] }>; textErrors: () => string[]; model: () => { due: unknown }; validate: () => Promise<unknown>; clearValidate: () => void; resetFields: () => void }
  type TypedWindow = Window & { typed: Typed }
  const FORMAT = 'Use the format DD/MM/YYYY'

  async function open(page: Page, query = '') {
    const posted: unknown[] = []
    await page.route('**/behaviour-sent*', (route) => {
      const request = route.request()
      const values = request.method() === 'POST' ? (request.postDataJSON() as { due: unknown }).due : new URL(request.url()).searchParams.getAll('due')
      posted.push(Array.isArray(values) && values.length < 2 ? values[0] : values)
      return route.fulfill({ status: 204 })
    })
    await page.goto(`/behaviour.html?page=vue-typed-date${query}`)
    const fields = page.getByRole('combobox')
    await expect(fields.first()).toBeVisible()
    const ask = <K extends keyof Typed>(name: K) => page.evaluate((key) => (window as unknown as TypedWindow).typed[key]() as never, name) as Promise<Awaited<ReturnType<Typed[K]>>>
    return {
      field: fields.first(), end: fields.last(), ask, title: page.getByRole('textbox', { name: 'Title' }),
      /** Presses "Save" as a person does: the press leaves the field first. */
      save: () => press(page, 'Save'),
      /** A submit that leaves no field, as a shortcut of the page causes it. */
      submit: () => page.evaluate(() => document.querySelector('form')!.requestSubmit()),
      async sent() {
        // Longer than the browser takes to start a request, so that one too many is seen.
        await page.waitForTimeout(150)
        return posted
      },
      async refuses(field: ReturnType<Page['getByRole']>, text: string, message: string) {
        await expect(field).toHaveValue(text)
        await expect(field).toHaveAttribute('aria-invalid', 'true')
        await expect(field).toHaveAccessibleDescription(message)
        await expect(field).toBeFocused()
      },
    }
  }

  for (const form of ['iform', 'native'] as const)
    test.describe(form, () => {
      const at = (query = '') => `&form=${form}${query}`

      for (const [name, text] of [['no date', 'soon'], ['a day that does not exist', '31/02/2027'], ['29 February of a common year', '29/02/2027'], ['unfinished', '16/01/20'], ['another order', '2026-01-16']] as const)
        test(`${name}: a press on Save sends nothing, says why and keeps the text`, async ({ page }) => {
          const { field, save, sent, refuses } = await open(page, at())
          // The click opens the panel, so the press on Save is a press outside of it too.
          await field.click()
          await field.fill(text)
          await save()
          expect(await sent()).toEqual([])
          await refuses(field, text, FORMAT)
          // Correcting it ends the refusal.
          await field.fill('16/01/2026')
          await save()
          expect(await sent()).toEqual(['2026-01-16'])
          await expect(field).not.toHaveAttribute('aria-invalid')
        })

      test('a leap day is accepted', async ({ page }) => {
        const { field, save, sent } = await open(page, at())
        await field.fill('29/02/2028')
        await save()
        expect(await sent()).toEqual(['2028-02-29'])
      })

      for (const way of ['Tab', 'Enter', 'nothing'] as const)
        test(`${way} after the text, then a submit that leaves no field: nothing is sent`, async ({ page }) => {
          const { field, submit, sent, refuses } = await open(page, at())
          await field.fill('31/02/2027')
          await expect(field, 'no error while typing').not.toHaveAttribute('aria-invalid')
          if (way !== 'nothing') {
            await field.press(way)
            await expect(field).toHaveAttribute('aria-invalid', 'true')
          }
          await submit()
          expect(await sent()).toEqual([])
          await refuses(field, '31/02/2027', FORMAT)
        })

      test('pasted text is read as typed text is', async ({ page }) => {
        const { field, save, sent, refuses } = await open(page, at())
        const paste = async (text: string) => {
          await field.focus()
          await field.selectText()
          // What a paste does to the field, without the clipboard of the machine.
          await page.evaluate((value) => document.execCommand('insertText', false, value), text)
        }
        await paste('Friday 31/02/2027')
        await save()
        expect(await sent()).toEqual([])
        await refuses(field, 'Friday 31/02/2027', FORMAT)
        await paste('16/01/2026')
        await save()
        expect(await sent()).toEqual(['2026-01-16'])
      })

      test('emptied text clears the value and ends the refusal', async ({ page }) => {
        const { field, save, sent } = await open(page, at())
        await field.fill('31/02/2027')
        await save()
        await field.fill('')
        await save()
        expect(await sent()).toEqual([form === 'iform' ? null : undefined])
        await expect(field).not.toHaveAttribute('aria-invalid')
      })

      for (const panel of ['open', 'closed'] as const)
        test(`Escape with the panel ${panel} brings the old value back, which is then sent`, async ({ page }) => {
          const { field, title, save, sent } = await open(page, at())
          await field.fill('31/02/2027')
          if (panel === 'open') await field.click()
          else await title.click().then(() => field.focus())
          await field.press('Escape')
          await expect(field).toHaveValue('15/01/2026')
          await expect(field).not.toHaveAttribute('aria-invalid')
          await save()
          expect(await sent()).toEqual(['2026-01-15'])
        })

      test('a reset drops the refused text', async ({ page }) => {
        const { field, save, sent } = await open(page, at())
        await field.fill('31/02/2027')
        await save()
        await button(page, 'Reset').click()
        await expect(field).toHaveValue('15/01/2026')
        await expect(field).not.toHaveAttribute('aria-invalid')
        await save()
        expect(await sent()).toEqual(['2026-01-15'])
      })

      test('a day chosen in the panel takes the place of the refused text, also the day that was the value', async ({ page }) => {
        const { field, save, sent } = await open(page, at())
        await field.click()
        await field.fill('31/02/2027')
        await page.locator('[data-date="2026-01-15"]').click()
        await expect(field).toHaveValue('15/01/2026')
        await expect(field).not.toHaveAttribute('aria-invalid')
        await save()
        expect(await sent()).toEqual(['2026-01-15'])
      })

      test('a day that disabledDate blocks is refused', async ({ page }) => {
        const { field, save, sent, refuses } = await open(page, at('&min=2026-01-10'))
        await field.fill('09/01/2026')
        await save()
        expect(await sent()).toEqual([])
        await refuses(field, '09/01/2026', 'This date is not available')
        await field.fill('10/01/2026')
        await save()
        expect(await sent()).toEqual(['2026-01-10'])
      })

      for (const [locale, format, wrong, right] of [['en-US', 'D MMM YYYY', '31 Feb 2026', '16 feb 2026'], ['vi-VN', 'D MMMM, YYYY', '16 February, 2026', '16 Tháng 2, 2026'], ['en-US', 'MMMM D, YYYY', 'Feb 16, 2026', 'February 16, 2026']] as const)
        test(`month names in ${locale} as ${format}: read back in any case, and nothing else`, async ({ page }) => {
          const { field, save, sent } = await open(page, at(`&locale=${locale}&format=${encodeURIComponent(format)}`))
          await field.fill(wrong)
          await save()
          expect(await sent()).toEqual([])
          await expect(field).toHaveAttribute('aria-invalid', 'true')
          await field.fill(right)
          await save()
          expect(await sent()).toEqual(['2026-02-16'])
        })

      test('with no value yet, refused text is not sent as an empty field', async ({ page }) => {
        const { field, save, sent, refuses } = await open(page, at('&empty=on'))
        await field.fill('31/02/2027')
        await save()
        expect(await sent()).toEqual([])
        await refuses(field, '31/02/2027', FORMAT)
      })

      for (const [kind, text, message] of [['time', '25:00', 'Use the format HH:mm'], ['date-time', '15/01/2026 10:75', 'Use the format DD/MM/YYYY HH:mm']] as const)
        test(`${kind}: refused text sends nothing`, async ({ page }) => {
          const { field, save, sent, refuses } = await open(page, at(`&kind=${kind}`))
          await field.click()
          await field.fill(text)
          await save()
          expect(await sent()).toEqual([])
          await refuses(field, text, message)
          await field.press('Escape')
          await save()
          expect(await sent()).toEqual([kind === 'time' ? '08:00' : '2026-01-15 08:00'])
        })

      test('date-time: OK in the panel takes the text that was just typed, and stays open when it is refused', async ({ page }) => {
        const { field, save, sent } = await open(page, at('&kind=date-time'))
        await field.click()
        await field.fill('31/02/2027 09:00')
        await button(page, 'OK').click()
        await expect(field).toHaveAttribute('aria-invalid', 'true')
        await expect(page.getByRole('dialog')).toBeVisible()
        await field.fill('16/01/2026 09:00')
        await button(page, 'OK').click()
        await expect(page.getByRole('dialog')).toBeHidden()
        await save()
        expect(await sent()).toEqual(['2026-01-16 09:00'])
      })

      for (const [kind, old, wrong, right] of [['range', ['2026-01-10', '2026-01-20'], '31/02/2027', ['25/01/2026', '2026-01-25']], ['time-range', ['08:00', '17:30'], '25:00', ['18:00', '18:00']]] as const) {
        test(`${kind}: a refused end sends nothing, and typing the start does not bring the old end back`, async ({ page }) => {
          const { field, end, save, sent, refuses } = await open(page, at(`&kind=${kind}`))
          await end.click()
          await end.fill(wrong)
          await save()
          expect(await sent()).toEqual([])
          const message = kind === 'range' ? FORMAT : 'Use the format HH:mm'
          await refuses(end, wrong, message)
          await field.fill(kind === 'range' ? '11/01/2026' : '09:00')
          await save()
          expect(await sent()).toEqual([])
          await refuses(end, wrong, message)
          await end.fill(right[0])
          await save()
          expect(await sent()).toEqual([[kind === 'range' ? '2026-01-11' : '09:00', right[1]]])
          void old
        })

        test(`${kind}: one end typed and no other is not sent as no range`, async ({ page }) => {
          const { field, end, save, sent, refuses } = await open(page, at(`&kind=${kind}&empty=on`))
          await field.fill(right[0])
          await save()
          expect(await sent()).toEqual([])
          await refuses(end, '', kind === 'range' ? 'Enter both dates' : 'Enter both times')
          await field.fill('')
          await save()
          expect(await sent()).toEqual([form === 'iform' ? null : undefined])
        })
      }

      for (const [kind, message] of [['range', 'Enter both dates'], ['time-range', 'Enter both times']] as const)
        test(`${kind}: an end that was emptied beside a filled one is not sent with its old value`, async ({ page }) => {
          const { field, end, save, sent, refuses } = await open(page, at(`&kind=${kind}`))
          await end.click()
          await end.fill('')
          await save()
          expect(await sent()).toEqual([])
          await refuses(end, '', message)
          await field.fill('')
          await save()
          expect(await sent()).toEqual([form === 'iform' ? null : undefined])
        })

      test('time-range: a submit with the panel open sends the pair that the fields show', async ({ page }) => {
        const { field, end, submit, sent } = await open(page, at('&kind=time-range'))
        await field.click()
        await page.locator('[data-column="hour"] [data-value="9"]').click()
        await expect(field).toHaveValue('09:00')
        await submit()
        expect(await sent()).toEqual([['09:00', '17:30']])
        await expect(end).toHaveValue('17:30')
      })

      test('range: a submit with a new start in the open panel is refused, not sent as the old pair', async ({ page }) => {
        const { field, end, submit, sent } = await open(page, at('&kind=range'))
        await field.click()
        await page.locator('[data-date="2026-01-12"]').click()
        await expect(end).toHaveValue('')
        await submit()
        expect(await sent()).toEqual([])
        await expect(end).toHaveAccessibleDescription('Enter both dates')
      })

      test('range with a time: the pair chosen in the open panel is sent by a press on Save, and half of one is refused', async ({ page }) => {
        const { field, end, save, sent, refuses } = await open(page, at('&kind=range-time'))
        await field.click()
        await page.locator('[data-date="2026-01-16"]').click()
        await save()
        expect(await sent()).toEqual([])
        await refuses(end, '', 'Enter both dates')
        await expect(field).toHaveValue('16/01/2026 08:00')
        await end.click()
        await page.locator('[data-date="2026-01-18"]').click()
        await save()
        expect(await sent()).toEqual([['2026-01-16 08:00', '2026-01-18 17:00']])
      })

      for (const [kind, choice, value] of [['date-time', '[data-date="2026-01-16"]', '2026-01-16 08:00'], ['time', '[data-column="hour"] [data-value="9"]', '09:00'], ['time-range', '[data-column="hour"] [data-value="9"]', ['09:00', '17:30']]] as const)
        test(`${kind}: what is chosen in the open panel is sent by a press on Save`, async ({ page }) => {
          const { field, save, sent } = await open(page, at(`&kind=${kind}`))
          await field.click()
          await page.locator(choice).click()
          await save()
          expect(await sent()).toEqual([value])
        })

      test('range with a time: Escape drops the pair, for good, and a press on the empty page takes it', async ({ page }) => {
        const { field, save, sent } = await open(page, at('&kind=range-time'))
        for (const [leave, start] of [[() => field.press('Escape'), '10/01/2026 08:00'], [() => page.mouse.click(1200, 700), '16/01/2026 08:00']] as const) {
          await field.click()
          await page.locator('[data-date="2026-01-16"]').click()
          await page.locator('[data-date="2026-01-18"]').click()
          await leave()
          await expect(page.locator('[data-date="2026-01-16"]')).toBeHidden()
          await expect(field).toHaveValue(start)
          await save()
        }
        expect(await sent()).toEqual([['2026-01-10 08:00', '2026-01-20 17:00'], ['2026-01-16 08:00', '2026-01-18 17:00']])
      })

      test('time-range: a typed end that waits, and then the old time in the panel: what is shown is sent', async ({ page }) => {
        const { field, end, save, sent } = await open(page, at('&kind=time-range'))
        await field.fill('18:00')
        await field.press('Enter')
        await field.click()
        await page.locator('[data-column="hour"] [data-value="8"]').click()
        await expect(field).toHaveValue('08:00')
        await expect(end).toHaveValue('17:30')
        await save()
        expect(await sent()).toEqual([['08:00', '17:30']])
      })

      for (const how of ['requestSubmit()', 'button.click()'] as const)
        test(`a date that is still being typed is sent once by a script (${how})`, async ({ page }) => {
          const { field, submit, sent } = await open(page, at())
          await field.fill('16/01/2026')
          if (how === 'requestSubmit()') await submit()
          else await page.evaluate(() => document.querySelector<HTMLButtonElement>('button[type="submit"]')!.click())
          expect(await sent()).toEqual(['2026-01-16'])
        })

      test('time-range: an end before the start is not sent as the old pair', async ({ page }) => {
        const { end, save, sent, refuses } = await open(page, at('&kind=time-range'))
        await end.fill('07:00')
        await save()
        expect(await sent()).toEqual([])
        await refuses(end, '07:00', 'The end is before the start')
        await end.press('Escape')
        await save()
        expect(await sent()).toEqual([['08:00', '17:30']])
      })
    })

  test('no form: a button that saves the model has the pair of the open panel, and the reason comes before the press for half of one', async ({ page }) => {
    const { field, save, ask, sent } = await open(page, '&form=none&kind=range-time')
    await field.click()
    await page.locator('[data-date="2026-01-16"]').click()
    await save()
    expect(await ask('textErrors')).toEqual(['Enter both dates'])
    await field.click()
    await page.locator('[data-date="2026-01-16"]').click()
    await page.locator('[data-date="2026-01-18"]').click()
    await save()
    expect(await sent()).toEqual([['2026-01-10 08:00', '2026-01-20 17:00'], ['2026-01-16 08:00', '2026-01-18 17:00']])
  })

  test('iform: finishFailed and validate() name the field once, with the reason, in place of its rules', async ({ page }) => {
    const { field, save, ask, sent } = await open(page, '&required=on&empty=on')
    await field.fill('31/02/2027')
    await save()
    const errorFields = [{ name: ['due'], errors: [FORMAT], warnings: [] }]
    expect((await ask('failed')).map((info) => info.errorFields)).toEqual([errorFields])
    expect(await ask('validate')).toEqual({ errorFields })
    await expect(page.getByText('Please enter Due')).toBeHidden()
    expect((await ask('model')).due).toBeNull()
    await field.fill('')
    await save()
    await expect(page.getByText('Please enter Due').first()).toBeVisible()
    expect(await sent()).toEqual([])
  })

  test('iform: validate() alone reads the text of the field that is still being typed', async ({ page }) => {
    const { field, ask } = await open(page)
    await field.fill('16/01/2026')
    expect(await ask('validate')).toEqual({ values: { title: 'Book', due: '2026-01-16' } })
    await field.fill('soon')
    expect(await ask('validate')).toEqual({ errorFields: [{ name: ['due'], errors: [FORMAT], warnings: [] }] })
    expect((await ask('model')).due, 'the model keeps the last date that was accepted').toBe('2026-01-16')
  })

  test('iform: clearValidate() takes the message away and not the text, which is still refused', async ({ page }) => {
    const { field, save, ask, sent, refuses } = await open(page)
    await field.fill('soon')
    await save()
    await ask('clearValidate')
    await expect(field).not.toHaveAttribute('aria-invalid')
    await expect(field).toHaveValue('soon')
    await save()
    expect(await sent()).toEqual([])
    await refuses(field, 'soon', FORMAT)
  })

  test('iform: a picker whose item has no name stops the submit too', async ({ page }) => {
    const { field, submit, sent, refuses } = await open(page, '&name=off')
    await field.fill('soon')
    await submit()
    expect(await sent()).toEqual([])
    await refuses(field, 'soon', FORMAT)
  })

  test('iform: validate() refuses the text of a picker whose item has no name', async ({ page }) => {
    const { field, ask } = await open(page, '&name=off')
    await field.fill('soon')
    expect(await ask('validate')).toEqual({ errorFields: [{ name: [], errors: [FORMAT], warnings: [] }] })
  })

  test('native: a button with formnovalidate sends the form as it is', async ({ page }) => {
    const { field, title, sent } = await open(page, '&form=native')
    await field.fill('soon')
    await title.click()
    await button(page, 'Draft').click()
    expect(await sent()).toEqual(['2026-01-15'])
  })

  test('textError tells a page without a form why the text is refused, and when that ends', async ({ page }) => {
    const { field, title, ask } = await open(page, '&form=native')
    await field.fill('soon')
    await title.click()
    expect(await ask('textErrors')).toEqual([FORMAT])
    expect(await field.evaluate((el: HTMLInputElement) => [el.checkValidity(), el.validationMessage])).toEqual([false, FORMAT])
    await field.fill('16/01/2026')
    await title.click()
    expect(await ask('textErrors')).toEqual([FORMAT, ''])
    expect(await field.evaluate((el: HTMLInputElement) => el.checkValidity())).toBe(true)
  })

  test('the message does not move the button away from under the press that caused it', async ({ page }) => {
    const { field, ask } = await open(page)
    await field.fill('soon')
    const box = (await button(page, 'Save below').boundingBox())!
    // Near the top edge, which the message moves down past the pointer.
    await page.mouse.move(box.x + box.width / 2, box.y + 2)
    await page.mouse.down()
    await page.waitForTimeout(100)
    expect((await button(page, 'Save below').boundingBox())!.y).toBe(box.y)
    await page.mouse.up()
    await expect(field).toHaveAccessibleDescription(FORMAT)
    await expect.poll(async () => (await ask('failed')).length).toBe(1)
  })
})

// The examples have a short text at the end of the header; a page puts buttons or a long title there.
test.describe('drawer header', () => {
  const pages = { vue: '/?example=drawer/basic', react: '/react.html?example=drawer/open', html: '/html.html?example=drawer/open', svelte: '/svelte.html?example=drawer/open', blade: '/blade/drawer/basic.html?' }
  for (const [adapter, url] of Object.entries(pages))
    for (const dir of ['ltr', 'rtl'])
      test(`${adapter} ${dir}: what stands at the end of the header is not under the close button`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.goto(`${url}&dir=${dir}`)
        if (adapter === 'vue' || adapter === 'blade') await button(page, 'Edit post').click()
        const drawer = page.locator('dialog[open]')
        await expect(drawer).toBeVisible()
        for (const title of ['Edit post', 'A long title that needs more than one line in the header of a drawer, whatever its width is on the page'])
          expect(
            await drawer.evaluate((el, title) => {
              const part = (name: string) => el.querySelector<HTMLElement>(`[data-part="${name}"], .ispa-drawer__${name}`)!
              part('title').textContent = title
              const text = document.createRange()
              text.selectNodeContents(part('title'))
              const close = part('close').getBoundingClientRect()
              const under = (box: DOMRect) => box.left < close.right && box.right > close.left && box.top < close.bottom && box.bottom > close.top
              return { extra: under(part('extra').getBoundingClientRect()), title: [...text.getClientRects()].some(under) }
            }, title),
            title,
          ).toEqual({ extra: false, title: false })
      })
})

// The same rule in the other adapters: a form that the browser sends, also with `novalidate`, never has the old value of a picker whose fields show something else.
for (const adapter of ['react', 'html', 'svelte', 'astro', 'blade'])
  test.describe(`${adapter}: what a picker shows is what the form sends`, () => {
    const OLD = ['2026-01-15', '2026-01-10 08:00', '2026-01-20 17:00']

    async function open(page: Page) {
      const posted: string[][] = []
      await page.route('**/behaviour-sent*', (route) => {
        posted.push([...new URL(route.request().url()).searchParams.values()].map((value) => value.replace('T', ' ')))
        return route.fulfill({ status: 204 })
      })
      await page.goto(adapter in rendered ? `${rendered[adapter]}/picker-draft.html` : `/behaviour.html?page=${adapter}-picker-draft`)
      const [due, start, end] = [page.getByRole('combobox', { name: 'Due' }), page.getByRole('combobox', { name: 'Start date' }), page.getByRole('combobox', { name: 'End date' })]
      await expect(end).toHaveValue('2026-01-20 17:00')
      return {
        due, start, end,
        save: () => press(page, 'Save'),
        day: (date: string) => page.locator(`[data-date="${date}"]`).locator('visible=true').click(),
        async sent() {
          // Longer than the browser takes to start a request, so that one too many is seen.
          await page.waitForTimeout(150)
          return posted
        },
        async refuses(field: ReturnType<Page['getByRole']>, text: string, message: string) {
          await expect(field).toHaveValue(text)
          await expect(field).toHaveAttribute('aria-invalid', 'true')
          await expect(field).toHaveAccessibleDescription(message)
          await expect(field).toBeFocused()
        },
      }
    }

    for (const novalidate of [false, true])
      test(`text that is no date stays, with the reason under a field of the same height, and nothing is sent${novalidate ? ', with novalidate' : ''}`, async ({ page }) => {
        const { due, save, sent, refuses } = await open(page)
        if (novalidate) await page.evaluate(() => (document.querySelector('form')!.noValidate = true))
        const box = page.locator('[data-part="field"], .ispa-picker__field').first()
        const before = (await box.boundingBox())!
        await due.click()
        await due.fill('31/02/2027')
        await save()
        expect(await sent()).toEqual([])
        await refuses(due, '31/02/2027', 'Use the format DD/MM/YYYY')
        const reason = (await page.getByText('Use the format DD/MM/YYYY').boundingBox())!
        expect((await box.boundingBox())!.height).toBe(before.height)
        expect(reason.y).toBeGreaterThanOrEqual(before.y + before.height)
        // A script that reads the form has no old date either.
        if (adapter !== 'react') expect(await page.evaluate(() => new FormData(document.querySelector('form')!).has('due'))).toBe(false)
        await page.evaluate(() => document.querySelector('form')!.requestSubmit())
        expect(await sent()).toEqual([])
        await due.fill('29/02/2028')
        await save()
        expect(await sent()).toEqual([['2028-02-29', ...OLD.slice(1)]])
        await expect(due).not.toHaveAttribute('aria-invalid')
      })

    test('a pair chosen in the open panel is sent by a press on Save, and half of one is refused', async ({ page }) => {
      const { start, end, day, save, sent, refuses } = await open(page)
      await start.click()
      await day('2026-01-16')
      await save()
      expect(await sent()).toEqual([])
      await refuses(end, '', 'Enter both dates')
      await expect(start).toHaveValue('2026-01-16 08:00')
      await end.click()
      await day('2026-01-18')
      await save()
      expect(await sent()).toEqual([[OLD[0], '2026-01-16 08:00', '2026-01-18 17:00']])
    })

    test('a press on the empty page takes the pair of the open panel, and refuses half of one', async ({ page }) => {
      const { start, end, day, save, sent } = await open(page)
      await start.click()
      await day('2026-01-16')
      await page.getByText('Plain text').click()
      await expect(end).toHaveAccessibleDescription('Enter both dates')
      await end.click()
      await day('2026-01-18')
      await page.getByText('Plain text').click()
      await expect(end).not.toHaveAttribute('aria-invalid')
      await expect(start).toHaveValue('2026-01-16 08:00')
      await save()
      expect(await sent()).toEqual([[OLD[0], '2026-01-16 08:00', '2026-01-18 17:00']])
    })

    test('a finger that scrolls the page beside the open panel neither closes it nor takes or drops the choice', async ({ browser, browserName, baseURL }) => {
      test.skip(browserName !== 'chromium', 'only the protocol of Chromium can scroll with a finger')
      const context = await browser.newContext({ baseURL, hasTouch: true, viewport: { width: 1280, height: 600 } })
      const page = await context.newPage()
      const { start, end, day, sent } = await open(page)
      await page.evaluate(() => (document.body.style.paddingBottom = '2000px'))
      await start.click()
      await day('2026-01-16')
      const client = await context.newCDPSession(page)
      // Step by step: the ready-made scroll gesture of the protocol scrolls nothing in Chromium on Linux. The finger rests before it leaves:
      // after a quick one the page rolls on, and the field leaves the screen with its panel.
      const finger = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...at: number[]) => client.send('Input.dispatchTouchEvent', { type, touchPoints: at.map((y) => ({ x: 1200, y })) })
      await finger('touchStart', 400)
      for (const y of [385, 370, 355, 340]) {
        await finger('touchMove', y)
        await page.waitForTimeout(30)
      }
      await page.waitForTimeout(250)
      await finger('touchMove', 340)
      await finger('touchEnd')
      const scrolled = await page.evaluate(() => scrollY)
      expect(scrolled).toBeGreaterThan(0)
      expect(scrolled).toBeLessThan(80)
      await day('2026-01-18')
      await expect(start).toHaveValue('2026-01-16 08:00')
      await page.touchscreen.tap(1200, 400)
      await expect(page.locator('[data-date="2026-01-18"]').locator('visible=true')).toHaveCount(0)
      await expect(end).toHaveValue('2026-01-18 17:00')
      await page.evaluate(() => document.querySelector('form')!.requestSubmit())
      expect(await sent()).toEqual([[OLD[0], '2026-01-16 08:00', '2026-01-18 17:00']])
      await context.close()
    })

    test('Escape and a reset bring the old value back, for good', async ({ page }) => {
      const { due, start, day, save, sent } = await open(page)
      await start.click()
      await day('2026-01-16')
      await day('2026-01-18')
      await start.press('Escape')
      await expect(start).toHaveValue('2026-01-10 08:00')
      await due.fill('soon')
      await due.press('Enter')
      await expect(due).toHaveAttribute('aria-invalid', 'true')
      await button(page, 'Reset').click()
      // A bound input of Svelte has no default value: a reset empties it, and the page has `null`.
      const empty = adapter === 'svelte'
      await expect(due).toHaveValue(empty ? '' : '15/01/2026')
      await expect(due).not.toHaveAttribute('aria-invalid')
      await save()
      expect(await sent()).toEqual([empty ? ['', '', ''] : OLD])
    })
  })
