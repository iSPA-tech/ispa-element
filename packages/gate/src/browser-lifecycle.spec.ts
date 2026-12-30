import { chromium, expect, test, type Page } from '@playwright/test'

// What happens to a form when it is not a person with a keyboard who fills it: a browser that puts the values back after Back or a reload, a page
// that comes out of its cache, an autofill, a script that is slower than the person. In every case three things have to say the same: what the
// person sees, what the form sends, and what the page has in its model.
//
// The pages are in apps/docs/src/browser-lifecycle (rendered on a server by the dev server), packages/astro/test/behaviour and, for Blade,
// data-integrity/every, which has every control. Real here: Back, a reload, the cache of the browser, submits and answers. Simulated: an autofill,
// by writing the value and sending the events that browsers send for it. No password manager and no profile of a person is used.
//
// When a browser puts values back, measured with Playwright 1.66: Firefox after Back and a reload, WebKit after Back, both before any script;
// Chromium after Back, after the deferred scripts. None sends an event. Fields with `autocomplete="off"` and passwords stay as the server wrote them.

type Adapter = 'vue' | 'react' | 'svelte' | 'html' | 'astro'
const ADAPTERS: Adapter[] = ['vue', 'react', 'svelte', 'html', 'astro']
/** Here the page holds the values and writes them back. In the others the native control holds the value, and the one that was put back counts. */
const HELD: Adapter[] = ['vue', 'react']
const urlOf = (adapter: Adapter, query = '') => (adapter === 'astro' ? '/astro-behaviour/browser-lifecycle.html' : `/browser-lifecycle/${adapter}.html${query}`)
const SENT = '/browser-lifecycle/sent'

type State = Record<string, unknown>
const FIRST: State = { title: 'Dune', notes: 'Old', copies: 1, agree: false, genre: 'novel', lent: false, score: 20, rating: 2, shelf: 'a', due: '2026-01-15' }

const settled = async (page: Page) => {
  await page.locator('html[data-ready]').waitFor({ state: 'attached' })
  await page.evaluate(() => new Promise((done) => (document.readyState === 'complete' ? done(0) : addEventListener('load', done))))
  // The tags of svelte come with an import of their own.
  await page.waitForTimeout(400)
}

/** What a person sees and a screen reader hears, what the form would send, and the model; each with the values of `FIRST`. */
const stateOf = (page: Page) =>
  page.evaluate(() => {
    const nameOf = (el: Element) =>
      (el.getAttribute('aria-label') ?? (el as HTMLInputElement).labels?.[0]?.textContent ?? document.getElementById(el.getAttribute('aria-labelledby') ?? '')?.textContent ?? '').trim()
    const all = [...document.querySelectorAll<HTMLInputElement>('input:not([type="hidden"]), textarea, select, [role="slider"], [role="switch"]')].filter((el) => !el.hasAttribute('data-drawn'))
    const find = (name: string) => all.find((el) => nameOf(el).startsWith(name))
    const on = (name: string) => find(name) && (find(name)!.checked ?? find(name)!.getAttribute('aria-checked') === 'true')
    const value = (name: string) => find(name)?.value ?? find(name)?.getAttribute('aria-valuenow') ?? undefined
    const number = (text: unknown) => (text === undefined || text === '' ? undefined : Number(text))
    // The picker of React sends the text that it shows.
    const day = (text: string | undefined) => text && text.split('/').reverse().join('-')
    const words = (el: Element | undefined) => (el?.getAttribute('aria-describedby') ?? '').split(' ').map((id) => document.getElementById(id)?.textContent ?? '').join(' ') + (el?.closest('[class*="select"]')?.textContent ?? '')
    const rating = document.querySelector('[aria-label="Rating"]')
    const shown: Record<string, unknown> = {
      title: value('Title'), notes: value('Notes'), copies: number(value('Copies')), agree: on('Agree'), lent: on('Lent'), score: number(value('Score')),
      genre: document.querySelector<HTMLInputElement>('input[type="radio"][name^="genre"]:checked')?.value,
      rating: number(rating?.getAttribute('aria-valuenow') ?? rating?.querySelector<HTMLInputElement>('input:checked')?.value),
      shelf: find('Shelf') && /Shelf ([ABC])/.exec(words(find('Shelf')))?.[1]?.toLowerCase(), due: day(value('Due')),
    }
    // What is drawn beside the value: the rail of the slider, and the counts.
    const rail = [...document.querySelectorAll<HTMLElement>('[style*="--slider-pos"]')][0]?.style.getPropertyValue('--slider-pos')
    const counts = [...document.querySelectorAll('[data-part="count"], [class$="__count"]')].map((el) => Number(el.textContent))
    const form = new FormData(document.querySelector('form')!)
    const has = (name: string) => document.querySelector(`[name="${name}"]`) !== null
    const text = (name: string) => (has(name) ? String(form.get(name) ?? '') : undefined)
    const sends: Record<string, unknown> = {
      title: text('title'), notes: text('notes')?.replaceAll('\r\n', '\n'), copies: number(text('copies')), agree: form.has('agree'), genre: text('genre'), lent: has('lent') ? form.has('lent') : undefined,
      score: number(text('score')), rating: number(text('rating')), shelf: text('shelf'), due: day(text('due')),
    }
    const model = (window as never as { di: { model(): Record<string, unknown> | null } }).di.model()
    return { shown, sends, model, rail: rail && Math.round(parseFloat(rail)), counts, places: [...document.querySelectorAll('[role="treeitem"]')].map((el) => el.getAttribute('aria-checked') === 'true'), boxes: [...document.querySelectorAll<HTMLInputElement>('[name="places"]')].map((el) => el.checked) }
  })

/** The three are one, and what is drawn is of the same value. Gives what is shown. */
async function agreed(page: Page) {
  const state = await stateOf(page)
  const shown = Object.fromEntries(Object.entries(state.shown).filter(([, value]) => value !== undefined))
  // A page that shows nothing would agree with everything.
  expect(Object.keys(shown).length).toBeGreaterThanOrEqual(8)
  for (const other of [state.sends, state.model])
    if (other) expect(Object.fromEntries(Object.keys(shown).filter((key) => other[key] !== undefined).map((key) => [key, other[key]]))).toEqual(Object.fromEntries(Object.entries(shown).filter(([key]) => other[key] !== undefined)))
  expect(state.rail).toBe(shown.score)
  if (state.counts.length) expect(state.counts).toEqual([String(shown.title).length, String(shown.notes).length])
  expect(state.places).toEqual(state.boxes)
  return shown
}

async function change(page: Page) {
  const box = (name: string) => page.getByRole('textbox', { name }).or(page.getByRole('spinbutton', { name })).or(page.getByLabel(name, { exact: true })).first()
  await box('Title').fill('Emma')
  await box('Notes').fill('Newer')
  await box('Secret').fill('invented')
  await box('Copies').fill('7')
  await page.getByRole('checkbox', { name: 'Agree' }).check()
  await page.getByRole('radio', { name: 'Essay' }).check()
  await page.getByRole('switch', { name: 'Lent' }).click()
  await page.getByRole('slider', { name: 'Score' }).press('ArrowRight')
  const rating = page.locator('[aria-label="Rating"]')
  if ((await rating.count()) && (await rating.getAttribute('role')) === 'slider') await rating.press('ArrowRight')
  else if (await rating.count()) await rating.locator('input').nth(2).check({ force: true })
  if (await page.getByRole('combobox', { name: 'Shelf' }).count()) {
    await page.getByRole('combobox', { name: 'Shelf' }).click()
    await page.getByRole('option', { name: 'Shelf B' }).click()
  }
  if (await page.getByRole('combobox', { name: 'Due' }).count()) {
    await page.getByRole('combobox', { name: 'Due' }).fill('28/02/2027')
    await page.keyboard.press('Tab')
  }
  const hanoi = page.getByRole('treeitem', { name: 'Hanoi' })
  if (await hanoi.count()) await hanoi.press('Space')
  await page.waitForTimeout(100)
}
const CHANGED: State = { title: 'Emma', notes: 'Newer', copies: 7, agree: true, genre: 'essay', lent: true, score: 21, rating: 3, shelf: 'b', due: '2027-02-28' }
const part = (values: State, keys: object) => Object.fromEntries(Object.keys(keys).map((key) => [key, values[key]]))

const HOW = {
  'Back without the cache': async (page: Page) => {
    await page.goto(SENT)
    await page.goBack()
  },
  'a reload': (page: Page) => page.reload(),
}

for (const adapter of ADAPTERS)
  test.describe(`restored ${adapter}`, () => {
    for (const [how, act] of Object.entries(HOW))
      test(`${adapter}: after ${how} the page shows, sends and holds one value`, async ({ page, browserName }) => {
        await page.goto(urlOf(adapter))
        await settled(page)
        const first = await agreed(page)
        expect(first).toEqual(part(FIRST, first))
        await change(page)
        const changed = await agreed(page)
        expect(changed).toEqual(part(CHANGED, changed))

        await act(page)
        await settled(page)
        const after = await agreed(page)
        const put = how !== 'a reload' || browserName === 'firefox'
        // Without this a browser that puts nothing back would pass as well.
        expect(after.title).toBe(put && !HELD.includes(adapter) ? 'Emma' : 'Dune')
        expect(after.agree).toBe(put && !HELD.includes(adapter))
        expect(await page.getByLabel('Secret').first().inputValue()).toBe('')

        // A reset gives the values of the server, not those that were put back.
        await page.getByRole('button', { name: 'Reset' }).click()
        await page.waitForTimeout(100)
        const reset = await agreed(page)
        expect(reset).toEqual(part(FIRST, reset))
        // And the controls still answer.
        await change(page)
        expect(await agreed(page)).toEqual(changed)
      })

    // The form of Vue never leaves the page: it hands the values to the page.
    if (adapter !== 'vue') test(`${adapter}: a form that was sent can be sent again after Back`, async ({ page }) => {
      await page.goto(urlOf(adapter))
      await settled(page)
      const bodies: string[] = []
      page.on('request', (request) => request.method() === 'POST' && bodies.push(request.postData() ?? ''))
      for (const title of ['Emma', 'Persuasion']) {
        await page.getByRole('textbox', { name: 'Title' }).fill(title)
        await page.getByRole('button', { name: 'Save' }).click()
        await expect(page.getByText('Sent')).toBeVisible()
        await page.goBack()
        await settled(page)
        await agreed(page)
      }
      expect(bodies.map((body) => new URLSearchParams(body).get('title'))).toEqual(['Emma', 'Persuasion'])
    })
  })

// Every control of the Blade package, those with `x-model` too. A control that posts through a hidden input starts again with the value of the server.
test.describe('restored blade', () => {
  const PAGE = '/blade/data-integrity/every.html'
  type Every = Record<string, { sends: string; shows: string; drawn: string }>
  const ready = async (page: Page) => {
    await page.waitForFunction(() => 'di' in window && 'Alpine' in window && document.readyState === 'complete')
    await page.waitForTimeout(400)
  }
  const every = (page: Page) =>
    page.evaluate(() => {
      const data = [...new FormData(document.querySelector('form')!)].map(([name, value]) => [name.replace(/\[.*$/, ''), typeof value === 'string' ? value : value.name])
      return Object.fromEntries(
        [...document.querySelectorAll<HTMLElement>('[data-control]')].map((el) => {
          const name = el.dataset.control!
          const look = [...el.querySelectorAll<HTMLInputElement>('input:not([type="hidden"]), textarea, select, [role]')].map((one) => [one.type === 'checkbox' || one.type === 'radio' ? one.checked : one.value, one.type === 'checkbox' && one.disabled, ...['aria-checked', 'aria-selected', 'aria-valuenow'].map((state) => one.getAttribute(state))])
          const text = [...el.querySelectorAll<HTMLElement>('[data-part="count"], [data-part="cell"], [data-part="tooltip"], [data-part="text"], [data-part="tag"], [data-part="value"]')].map((one) => (one.hidden ? '' : one.textContent!.trim()))
          return [name, { sends: JSON.stringify(data.filter(([key]) => key === name)), shows: JSON.stringify(look), drawn: JSON.stringify([text, el.querySelector<HTMLElement>('[style*="--slider-pos"]')?.style.getPropertyValue('--slider-pos'), el.querySelector<HTMLElement>('[data-part="clear"]')?.hidden]) }]
        }),
      ) as Every
    })

  async function changeEvery(page: Page) {
    const control = (name: string) => page.locator(`[data-control="${name}"]`)
    const type = async (name: string, text: string, end = 0) => {
      await control(name).locator('input:not([type="hidden"]):not([type="color"]), textarea').nth(end).fill(text)
      await page.keyboard.press('Tab')
    }
    for (const [name, text, end] of [['input', 'newer'], ['textarea', 'newer'], ['number', '7'], ['complete', 'newer'], ['otp', '3456'], ['color', '#778899'], ['date', '28/02/2027'], ['range', '25/01/2026', 1], ['time', '10:10'], ['times', '18:00', 1], ['held_number', '7'], ['held_complete', 'newer'], ['held_date', '28/02/2027'], ['held_time', '10:10']] as Array<[string, string, number?]>) await type(name, text, end)
    await control('checkbox').getByRole('checkbox').check()
    await control('boxes').getByRole('checkbox', { name: 'Two' }).check()
    await control('radios').getByRole('radio', { name: 'Two' }).check()
    for (const name of ['switch', 'held_switch']) await control(name).getByRole('switch').click()
    for (const name of ['slider', 'held_slider']) await control(name).getByRole('slider').press('ArrowRight')
    for (const name of ['rate', 'chips']) await control(name).getByRole('radio', { checked: true }).press('ArrowRight')
    await control('tree').getByRole('treeitem', { name: 'Hanoi' }).last().press('Space')
    await control('select').getByRole('combobox').click()
    await page.keyboard.type('Two')
    await page.keyboard.press('Enter')
    await page.waitForTimeout(150)
  }

  for (const [how, act] of Object.entries(HOW))
    test(`blade: after ${how} every control shows and sends one value, and a reset gives the one of the server`, async ({ page, browserName }) => {
      await page.goto(PAGE)
      await ready(page)
      const first = await every(page)
      await changeEvery(page)
      const changed = await every(page)
      await act(page)
      await ready(page)
      const after = await every(page)
      const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
      // Each control is wholly as it was at first, or wholly as the person left it.
      expect(Object.keys(after).filter((name) => !same(after[name], first[name]) && !same(after[name], changed[name]))).toEqual([])
      if (how !== 'a reload' || browserName === 'firefox') for (const name of ['input', 'textarea', 'checkbox', 'boxes', 'radios', 'slider', 'rate', 'chips', 'otp']) expect(after[name], name).toEqual(changed[name])

      await page.evaluate(() => document.querySelector('form')!.reset())
      await page.waitForTimeout(150)
      const reset = await every(page)
      expect(Object.keys(reset).filter((name) => !same(reset[name], first[name]))).toEqual([])
    })
})

// A browser that fills a form writes the value and sends `input` and `change`, and no key. It may do so before the scripts of the page run.
const fill = (page: Page, values: Record<string, string>, events: boolean) =>
  page.evaluate(
    ([values, events]) => {
      for (const [name, value] of Object.entries(values as Record<string, string>)) {
        const el = document.querySelector<HTMLInputElement>(`[name="${name}"]`)!
        // Past the property that React puts on the element, as the browser itself does.
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, value)
        if (events) for (const type of ['input', 'change']) el.dispatchEvent(new Event(type, { bubbles: true, composed: true }))
      }
    },
    [values, events] as const,
  )
const FILLED = { title: 'Emma', notes: 'Newer', copies: '7' }
const SCRIPTS = /\/browser-lifecycle\/(vue|react|svelte|plain)\.ts|\/browser-lifecycle\/element\.js|\/_astro\/.*\.js/

for (const adapter of ADAPTERS)
  test.describe(`filled ${adapter}`, () => {
    test(`${adapter}: a value that comes with events and without a key is the value of the page`, async ({ page }) => {
      const said: string[] = []
      page.on('console', (message) => said.push(message.text()))
      await page.goto(urlOf(adapter))
      await settled(page)
      await fill(page, { ...FILLED, secret: 'invented-secret' }, true)
      await page.waitForTimeout(100)
      expect(await agreed(page)).toMatchObject({ title: 'Emma', notes: 'Newer', copies: 7 })
      expect(await page.evaluate(() => new FormData(document.querySelector('form')!).get('secret'))).toBe('invented-secret')
      const { model } = await stateOf(page)
      if (model) expect(model.secret).toBe('invented-secret')
      // The password is in the field, and in no attribute and no message. Vue and React themselves copy the value of a field that they hold into its `value` attribute.
      const written = await page.evaluate(() => [...document.querySelectorAll('*')].flatMap((el) => [...el.attributes].filter((one) => one.value.includes('invented-secret')).map((one) => `${el.localName}[${one.name}]`)))
      expect(written).toEqual(HELD.includes(adapter) ? ['input[value]'] : [])
      expect(said.filter((text) => text.includes('invented-secret'))).toEqual([])
    })

    test(`${adapter}: a value that is in the fields before the scripts run ${HELD.includes(adapter) ? 'gives way to the one of the page' : 'is taken over'}`, async ({ page }) => {
      let go = () => {}
      const gate = new Promise<void>((resolve) => (go = resolve))
      await page.route(SCRIPTS, async (route) => {
        await gate
        await route.continue()
      })
      await page.goto(urlOf(adapter), { waitUntil: 'commit' })
      await page.locator('[name="due"], [name="genre"]').last().waitFor({ state: 'attached' })
      await fill(page, FILLED, false)
      if (adapter === 'react') await fill(page, { login: 'invented-name' }, false)
      go()
      await settled(page)
      // On a page that nobody left React writes nothing to a number: it hears of it when the person comes into the field, as in every version.
      if (adapter === 'react') await page.locator('[name="copies"]').focus()
      expect(await agreed(page)).toMatchObject(HELD.includes(adapter) ? { title: 'Dune', notes: 'Old', copies: 1 } : { title: 'Emma', notes: 'Newer', copies: 7 })
      // A field that React does not hold keeps what is in it.
      if (adapter === 'react') expect(await page.evaluate(() => new FormData(document.querySelector('form')!).get('login'))).toBe('invented-name')
    })
  })

// A page that nobody left: opened, and loaded once more, where the browser may put values back but the person changed none.
type Late = { late: { first: Record<string, unknown>; now(): Record<string, unknown>; come(): void }; again(): void }
for (const how of ['opened', 'loaded once more'])
  test.describe(`a page that is ${how}`, () => {
    const open = async (page: Page, url: string) => {
      await page.goto(url)
      await settled(page)
      if (how === 'opened') return
      await page.reload()
      await settled(page)
    }
    test(`${how}: svelte keeps a saved value whose options, limit or nodes come late`, async ({ page }) => {
      await open(page, '/browser-lifecycle/late.html')
      const first = await page.evaluate(() => (window as never as Late).late.first)
      expect(await page.evaluate(() => (window as never as Late).late.now())).toEqual(first)
      await page.evaluate(() => (window as never as Late).late.come())
      await expect(page.getByRole('treeitem')).not.toHaveCount(0)
      await page.waitForTimeout(100)
      expect(await page.evaluate(() => (window as never as Late).late.now())).toEqual(first)
      await expect(page.locator('input[type="radio"]:checked')).toHaveCount(2)
    })

    test(`${how}: a radio group of vue leaves the other controls in it alone`, async ({ page }) => {
      await open(page, '/browser-lifecycle/nested.html')
      const sent = () => page.evaluate(() => new URLSearchParams(new FormData(document.querySelector('form')!) as never).toString())
      expect(await sent()).toBe('delivery=courier&gift=on&own=on&speed=fast')
      await page.evaluate(() => (window as never as Late).again())
      await page.waitForTimeout(100)
      expect(await sent()).toBe('delivery=courier&gift=on&own=on&speed=fast')
    })
  })

/** Hold the scripts, let `early` type, let the scripts run. */
async function whileStarting(page: Page, url: string, scripts: RegExp, last: string, early: () => Promise<void>) {
  let go = () => {}
  const gate = new Promise<void>((resolve) => (go = resolve))
  await page.route(scripts, async (route) => {
    await gate
    await route.continue()
  })
  await page.goto(url, { waitUntil: 'commit' })
  await page.locator(last).last().waitFor({ state: 'attached' })
  await early()
  go()
}
for (const [name, text, more, typed] of [['number', '5.', '5', '5.5'], ['held_number', '2', '5', '25']] as const)
  test(`blade: ${name} keeps what a person types while the scripts start`, async ({ page }) => {
    const field = page.locator(`[name="${name}"]`)
    await whileStarting(page, '/blade/data-integrity/every.html', /\.(ts|js)(\?|$)/, '[data-control="held_times"] input', async () => {
      await field.fill('')
      await field.pressSequentially(text)
    })
    await page.waitForFunction(() => 'di' in window && 'Alpine' in window && document.readyState === 'complete')
    await page.waitForTimeout(300)
    await page.keyboard.type(more)
    expect(await field.inputValue()).toBe(typed)
    await page.keyboard.press('Tab')
    expect([await field.inputValue(), await field.getAttribute('aria-valuenow')]).toEqual([typed, typed])
  })

test('react: a number keeps what a person types while the scripts start', async ({ page }) => {
  const field = page.locator('[name="copies"]')
  await whileStarting(page, urlOf('react'), SCRIPTS, '[name="due"]', async () => {
    await field.fill('')
    await field.pressSequentially('2')
  })
  await settled(page)
  await page.keyboard.type('5')
  await page.keyboard.press('Tab')
  expect(await agreed(page)).toMatchObject({ copies: 25 })
})

test('blade: values that are in the fields before the scripts run are taken over, and those with `x-model` give way', async ({ page }) => {
  let go = () => {}
  const gate = new Promise<void>((resolve) => (go = resolve))
  await page.route(/\.(ts|js)(\?|$)/, async (route) => {
    await gate
    await route.continue()
  })
  await page.goto('/blade/data-integrity/every.html', { waitUntil: 'commit' })
  await page.locator('[data-control="held_times"] input').last().waitFor({ state: 'attached' })
  await fill(page, { input: 'newer', textarea: 'newer', number: '7', complete: 'newer', otp: '3456', held_number: '7', held_complete: 'newer' }, false)
  go()
  await page.waitForFunction(() => 'di' in window && 'Alpine' in window && document.readyState === 'complete')
  await page.waitForTimeout(300)
  const now = await page.evaluate(() => ({
    sent: Object.fromEntries(['input', 'textarea', 'number', 'complete', 'otp', 'held_number', 'held_complete'].map((name) => [name, new FormData(document.querySelector('form')!).get(name)])),
    number: document.querySelector('[name="number"]')!.getAttribute('aria-valuenow'),
    held: document.querySelector('[name="held_number"]')!.getAttribute('aria-valuenow'),
    cells: [...document.querySelectorAll('[data-control="otp"] [data-part="cell"]')].map((cell) => cell.textContent).join(''),
    count: document.querySelector('[data-control="textarea"] [data-part="count"]')?.textContent,
  }))
  expect(now.sent).toMatchObject({ input: 'newer', textarea: 'newer', number: '7', complete: 'newer', otp: '3456' })
  expect(now).toMatchObject({ number: '7', cells: '3456', count: expect.stringMatching(/^5/) })
  expect(now.held).toBe(now.sent.held_number)
  expect(now.sent.held_number).not.toBe('7')
  expect(now.sent.held_complete).not.toBe('newer')
})

// The headless Chromium of the tests has no such cache: this one is the whole browser, with the cache that Playwright switches off.
test.describe('from the cache of the browser', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Playwright keeps no page of Firefox or WebKit in its cache')
  for (const [name, url] of [...ADAPTERS.map((adapter) => [adapter, urlOf(adapter)]), ['vue drawn by its script', urlOf('vue', '?client')]] as Array<[string, string]>)
    test(`${name}: the page comes back as it was left, and answers`, async ({ baseURL }) => {
      const browser = await chromium.launch({ channel: 'chromium', ignoreDefaultArgs: ['--disable-back-forward-cache'] })
      try {
        const page = await browser.newPage({ baseURL })
        await page.addInitScript(() => {
          // The dev server keeps a socket open, and a page with one is not kept.
          Object.assign(window, { WebSocket: class extends EventTarget { close() {} send() {} } })
          addEventListener('pageshow', (event) => Object.assign(window, { persisted: event.persisted }))
        })
        await page.goto(url)
        await settled(page)
        await change(page)
        const left = await agreed(page)
        await page.goto(SENT)
        // Playwright waits for a load that a kept page does not have.
        await page.goBack({ waitUntil: 'commit' })
        await expect.poll(() => page.evaluate(() => (window as never as { persisted?: boolean }).persisted)).toBe(true)
        expect(await agreed(page)).toEqual(left)
        await page.getByRole('textbox', { name: 'Title' }).fill('Persuasion')
        await page.getByRole('checkbox', { name: 'Agree' }).uncheck()
        expect(await agreed(page)).toMatchObject({ title: 'Persuasion', agree: false })
      } finally {
        await browser.close()
      }
    })
})

// Which way of sending a form passes which check. In each form something is wrong: `native` has an empty required field, `picker` a date that cannot be
// read, `rules` an `IForm` whose rule refuses, `busy` a submit button that is loading. The words in the table: `sent`, a request arrives; `refused`, the
// rules refused it and `finishFailed` came; an empty string, nothing arrives. `heard` are the forms on which the browser raised `submit`, `by` the button whose
// name and value the request has. The guides have this table for the reader.
type Outcome = 'sent' | 'refused' | ''
const WAYS: Record<string, { act: (page: Page, name: string) => Promise<unknown>; heard: string[]; by: string | null } & Record<'native' | 'picker' | 'rules' | 'busy', Outcome>> = {
  'a click on Save': { act: (page, name) => page.getByRole('form', { name }).getByRole('button', { name: 'Save', exact: true }).click(), native: '', picker: '', rules: 'refused', busy: '', heard: ['rules', 'busy'], by: null },
  'Enter in a field': { act: (page, name) => page.getByRole('form', { name }).getByRole('textbox', { name: 'Title' }).press('Enter'), native: '', picker: '', rules: 'refused', busy: '', heard: ['rules'], by: null },
  'a button outside with `form`': { act: (page, name) => page.getByRole('button', { name: `Outside ${name}` }).click(), native: '', picker: '', rules: 'refused', busy: '', heard: ['rules', 'busy'], by: null },
  'requestSubmit()': { act: (page, name) => page.evaluate((id) => document.querySelector<HTMLFormElement>(`#${id}`)!.requestSubmit(), name), native: '', picker: '', rules: 'refused', busy: '', heard: ['rules', 'busy'], by: null },
  'a button with `formnovalidate`': { act: (page, name) => page.getByRole('form', { name }).getByRole('button', { name: 'Draft' }).click(), native: 'sent', picker: 'sent', rules: 'refused', busy: '', heard: ['native', 'picker', 'rules', 'busy'], by: 'draft' },
  '`novalidate` on the form': {
    act: async (page, name) => {
      await page.evaluate((id) => (document.querySelector<HTMLFormElement>(`#${id}`)!.noValidate = true), name)
      await page.getByRole('form', { name }).getByRole('button', { name: 'Save', exact: true }).click()
    },
    native: 'sent', picker: '', rules: 'refused', busy: '', heard: ['native', 'picker', 'rules', 'busy'], by: 'save',
  },
  'form.submit()': { act: (page, name) => page.evaluate((id) => HTMLFormElement.prototype.submit.call(document.querySelector(`#${id}`)), name), native: 'sent', picker: 'sent', rules: 'sent', busy: 'sent', heard: [], by: null },
}
for (const [way, { act, heard, by, ...outcome }] of Object.entries(WAYS))
  test(`${way}: what is sent, and what is not`, async ({ page }) => {
    const found: Record<string, Outcome> = {}
    const buttons = new Set<string | null>()
    const events: string[] = []
    for (const name of Object.keys(outcome)) {
      const sent: string[] = []
      await page.unrouteAll()
      await page.route('**/data-integrity-sent*', (route) => (sent.push(route.request().postData() ?? ''), route.fulfill({ body: 'ok' })))
      // `form.submit()` of `rules` leaves the page: the form has no address.
      page.on('request', (request) => request.isNavigationRequest() && name === 'rules' && new URL(request.url()).searchParams.has('title') && sent.push(new URL(request.url()).search.slice(1)))
      await page.goto('/data-integrity.html?page=vue-ways')
      await page.locator('html[data-ready]').waitFor({ state: 'attached' })
      await page.evaluate(() => {
        const heard = ((window as never as { heard: string[] }).heard = [] as string[])
        // Before every other listener: whether the browser raised the event at all.
        window.addEventListener('submit', (event) => heard.push((event.target as Element).id), true)
      })
      if (name === 'picker') {
        await page.getByRole('combobox', { name: 'Due' }).fill('soon')
        await page.getByRole('form', { name }).getByRole('textbox', { name: 'Title' }).click()
      }
      await act(page, name)
      await page.waitForTimeout(250)
      const told = sent.length ? [] : ((await page.evaluate(() => (window as never as { di: { model(): string[] } }).di.model())) ?? [])
      found[name] = sent.length ? 'sent' : told.includes('finishFailed') ? 'refused' : ''
      if (sent.length) buttons.add(new URLSearchParams(sent[0]).get('way'))
      // The page of `rules` is gone after `form.submit()`.
      if ((await page.evaluate(() => (window as never as { heard?: string[] }).heard?.length ?? 0)) > 0) events.push(name)
      page.removeAllListeners('request')
    }
    expect(found).toEqual(outcome)
    expect(events).toEqual(heard)
    expect([...buttons]).toEqual(Object.values(outcome).includes('sent') ? [by] : [])
  })
