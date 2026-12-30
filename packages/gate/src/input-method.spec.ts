import { expect, test, type CDPSession, type Locator, type Page } from '@playwright/test'

// Names that are written with an input method: a key that belongs to it, text that is not finished, and text that comes in parts. No case uses the
// input method of an operating system. In Chromium the protocol of the browser composes (`Input.imeSetComposition`, `Input.insertText`), so the events
// are the browser's own and in its order. Firefox and WebKit have no such command: there the same steps are synthetic events. The pages are
// apps/docs/src/data-integrity/compose.*, and the Astro one is in packages/astro/test/behaviour.

type Adapter = 'vue' | 'react' | 'svelte' | 'html' | 'blade' | 'astro'
const ADAPTERS: Adapter[] = ['vue', 'react', 'svelte', 'html', 'blade', 'astro']
/** The select of the others makes no tags. */
const TAGS: Adapter[] = ['vue', 'blade']
const urlOf = (adapter: Adapter) =>
  adapter === 'blade' ? '/blade/data-integrity/compose.html' : adapter === 'astro' ? '/astro-behaviour/data-integrity-compose.html' : `/data-integrity.html?page=${adapter}-compose`

type Ime = { compose: (text: string) => Promise<void>; commit: (text: string) => Promise<void>; key: (key: 'Enter' | 'Escape') => Promise<void> }
type Hooks = { saved: string[]; asked: string[]; again: () => void; show: () => void; di: { submits: () => Array<{ formData: Array<[string, string]>; model: Record<string, unknown> | null }>; model: () => Record<string, unknown> } }

async function chromiumIme(page: Page): Promise<Ime> {
  const cdp: CDPSession = await page.context().newCDPSession(page)
  return {
    compose: async (text) => void (await cdp.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length })),
    commit: async (text) => void (await cdp.send('Input.insertText', { text })),
    // The key code of a key that the input method has taken.
    async key(key) {
      await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code: key, windowsVirtualKeyCode: 229 })
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: 229 })
    },
  }
}

/** The same steps as events. WebKit ends the composition before the key that ended it, and marks that key with its code only. */
function syntheticIme(page: Page, webkit: boolean): Ime {
  let last = ''
  let on = false
  const write = async (text: string, end: boolean) => {
    await page.evaluate(([before, now, start, end]) => {
      const el = document.activeElement as HTMLInputElement
      const caret = el.selectionStart!
      if (start) el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, data: '' }))
      el.dispatchEvent(new CompositionEvent('compositionupdate', { bubbles: true, data: now as string }))
      const from = start ? caret : caret - (before as string).length
      const set = Object.getOwnPropertyDescriptor(el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value')!.set!
      const text = el.value.slice(0, from) + now + el.value.slice(start ? el.selectionEnd! : caret)
      set.call(el, text)
      el.setSelectionRange(from + (now as string).length, from + (now as string).length)
      el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertCompositionText', data: now as string, isComposing: true }))
      if (end) el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: now as string }))
    }, [last, text, !on, end] as const)
    last = end ? '' : text
    on = !end
  }
  return {
    compose: (text) => write(text, false),
    commit: (text) => write(text, true),
    key: (key) => page.evaluate(([key, composing]) => void document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: key as string, keyCode: 229, isComposing: composing as boolean, bubbles: true, cancelable: true })), [key, on && !webkit] as const),
  }
}

/** A keyboard that sends no composition, as UniKey does: it types the letters without marks, and at the end of a word it takes back what is wrong and types it again. */
async function telex(page: Page, text: string) {
  for (const word of text.split(/(?<= )/)) {
    const bare = word.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    let same = 0
    while (same < word.length && bare[same] === word[same]) same++
    // One change at a time, without a pause: a search sees each step.
    for (const letter of bare.trimEnd()) await page.keyboard.insertText(letter)
    if (same < bare.trimEnd().length) for (let i = bare.trimEnd().length; i > same; i--) await page.keyboard.press('Backspace')
    if (same < bare.trimEnd().length) await page.keyboard.insertText(word.trimEnd().slice(same))
    if (word.endsWith(' ')) await page.keyboard.insertText(' ')
  }
}

/** A keyboard that replaces the word at once, as the Vietnamese keyboard of macOS does in some fields. */
const replaceWith = (box: Locator, text: string) =>
  box.evaluate((el: HTMLInputElement, text) => {
    const from = el.value.lastIndexOf(' ', el.selectionStart! - 1) + 1
    const now = el.value.slice(0, from) + text + el.value.slice(el.selectionStart!)
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, now)
    el.setSelectionRange(from + text.length, from + text.length)
    el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertReplacementText', data: text }))
  }, text)

/**
 * Unfinished text is told after a pause of 400 ms. Only the cases about a pause let that time pass by itself: in the others a slow machine would
 * make a pause that the case does not have, so the page keeps such a timer until it is cleared. `pauses` counts those that wait.
 */
const holdPauses = (page: Page) =>
  page.addInitScript(() => {
    const waiting = new Set<number>()
    const { setTimeout: set, clearTimeout: clear } = window
    let last = 1e9
    window.setTimeout = ((fn: () => void, ms?: number, ...rest: unknown[]) => (ms === 400 ? (waiting.add(++last), last) : set(fn, ms, ...rest))) as typeof window.setTimeout
    window.clearTimeout = ((id?: number) => (waiting.delete(id!) ? undefined : clear(id))) as typeof window.clearTimeout
    Object.assign(window, { pauses: () => waiting.size })
  })
const pauses = (page: Page) => page.evaluate(() => (window as unknown as { pauses: () => number }).pauses())

async function open(page: Page, adapter: Adapter, browserName: string, pausing = false, query = '') {
  if (!pausing) await holdPauses(page)
  const questions: Array<{ text: string; answer: (names: string[]) => Promise<void> }> = []
  const requests: Array<Record<string, unknown>> = []
  await page.route('**/data-integrity-search*', (route) => void questions.push({ text: new URL(route.request().url()).searchParams.get('q')!, answer: (json) => route.fulfill({ json }) }))
  await page.route('**/data-integrity-sent*', (route) => {
    const body = route.request().postData() ?? ''
    requests.push(body.startsWith('{') ? JSON.parse(body) : listed(new URLSearchParams(body)))
    return route.fulfill({ json: {} })
  })
  await page.goto(urlOf(adapter) + query)
  if (!['blade', 'astro'].includes(adapter)) await expect(page.locator('html[data-ready]')).toBeAttached()
  // React draws the page, and gives the test its hooks, after the script of the page has run.
  await page.waitForFunction(() => 'di' in window && 'show' in window)
  const settled = async () => {
    await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done)))))
    await page.evaluate(() => fetch('/data-integrity.html', { method: 'HEAD' }).then(() => undefined))
  }
  return { ime: browserName === 'chromium' ? await chromiumIme(page) : syntheticIme(page, browserName === 'webkit'), questions, requests, settled }
}
function listed(entries: Iterable<[string, string]>) {
  const values: Record<string, unknown> = {}
  for (const [name, value] of entries) name.endsWith('[]') ? ((values[name.slice(0, -2)] ??= []) as string[]).push(value) : (values[name] = value)
  return values
}

test.use({ actionTimeout: 5000 })
const pageErrors = new WeakMap<Page, string[]>()
test.beforeEach(({ page }) => {
  const errors: string[] = []
  pageErrors.set(page, errors)
  page.on('pageerror', (error) => errors.push(error.message))
})
test.afterEach(({ page }) => expect(pageErrors.get(page)).toEqual([]))

const text = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true })
const combo = (page: Page, name: string) => page.getByRole('combobox', { name, exact: true })
const options = (page: Page) => page.getByRole('option').filter({ visible: true })
const save = (page: Page) => page.getByRole('button', { name: 'Save', exact: true }).first()
const caret = (box: Locator) => box.evaluate((el: HTMLInputElement) => el.selectionStart)
const NAME = 'Nguyễn Minh Vương'
/** How a Telex input method that composes shows the first word. */
const STEPS = ['N', 'Ng', 'Ngu', 'Nguy', 'Nguye', 'Nguyê', 'Nguyên', 'Nguyễn']

for (const adapter of ADAPTERS) {
  test.describe(adapter, () => {
    test('a composed name is sent as it was written, and the key that ends it sends nothing', async ({ page, browserName }) => {
      const { ime, requests, settled } = await open(page, adapter, browserName)
      for (const name of ['Note', 'Title']) {
        await text(page, name).focus()
        for (const step of STEPS) await ime.compose(step)
        await ime.key('Enter')
        await ime.commit('Nguyễn')
        await ime.compose(' Minh Vuong')
        await expect(text(page, name)).toHaveValue('Nguyễn Minh Vuong')
        await ime.commit(' Minh Vương')
        await expect(text(page, name)).toHaveValue(NAME)
      }
      await settled()
      expect(requests).toEqual([])
      await page.keyboard.press('Enter')
      await expect.poll(() => requests.length).toBe(1)
      expect(requests[0]).toMatchObject({ title: NAME, note: NAME })
    })

    test('a press on Save in the middle of a word loses nothing', async ({ page, browserName }) => {
      const { ime, requests } = await open(page, adapter, browserName)
      await text(page, 'Note').focus()
      await ime.compose('Trường Đại học')
      await text(page, 'Title').click()
      await ime.compose('Quản lý độc giả')
      await save(page).click()
      await expect.poll(() => requests.length).toBe(1)
      expect(requests[0]).toMatchObject({ title: 'Quản lý độc giả', note: 'Trường Đại học' })
    })

    test('an edit in the middle keeps the caret, also when the page renders again', async ({ page, browserName }) => {
      const { ime, requests } = await open(page, adapter, browserName)
      for (const name of ['Title', 'Note']) {
        const box = text(page, name)
        await box.fill('Đặng Hân')
        await box.evaluate((el: HTMLInputElement) => el.setSelectionRange(5, 5))
        await ime.compose('Thi')
        await page.evaluate(() => (window as unknown as Hooks).again?.())
        await expect(box).toHaveValue('Đặng ThiHân')
        expect(await caret(box)).toBe(8)
        await ime.compose('Thị')
        await ime.commit('Thị ')
        expect(await caret(box)).toBe(9)
        await telex(page, 'Ngọc ')
        await expect(box).toHaveValue('Đặng Thị Ngọc Hân')
        expect(await caret(box)).toBe(14)
        await page.keyboard.press('Backspace')
        await page.keyboard.press('Backspace')
        await expect(box).toHaveValue('Đặng Thị NgọHân')
        expect(await caret(box)).toBe(12)
      }
      await save(page).click()
      await expect.poll(() => requests.length).toBe(1)
      expect(requests[0]).toMatchObject({ title: 'Đặng Thị NgọHân', note: 'Đặng Thị NgọHân' })
    })

    test('a keyboard without composition events, and text with its marks apart', async ({ page, browserName }) => {
      const { requests } = await open(page, adapter, browserName)
      await text(page, 'Title').focus()
      await telex(page, 'Đường Nguyễn Thị Minh Khai')
      await expect(text(page, 'Title')).toHaveValue('Đường Nguyễn Thị Minh Khai')
      await text(page, 'Note').focus()
      const apart = 'Thư viện Công giáo'.normalize('NFD')
      await page.keyboard.insertText(`${apart} Duong`)
      await replaceWith(text(page, 'Note'), 'Đường')
      await expect(text(page, 'Note')).toHaveValue(`${apart} Đường`)
      await save(page).click()
      await expect.poll(() => requests.length).toBe(1)
      expect(requests[0]).toMatchObject({ title: 'Đường Nguyễn Thị Minh Khai', note: `${apart} Đường` })
    })

    test('a select chooses with the Enter of the person only', async ({ page, browserName }) => {
      const { ime, requests, settled } = await open(page, adapter, browserName)
      const box = combo(page, 'Reader')
      await box.click()
      await ime.compose('Đặn')
      await expect(options(page)).toHaveCount(1)
      await ime.key('Enter')
      await ime.key('Escape')
      await settled()
      await expect(box).toHaveAttribute('aria-expanded', 'true')
      await expect(box).toHaveValue('Đặn')
      await ime.commit('Đặng')
      await expect(options(page)).toHaveText(['Đặng Thị Ngọc Hân'])
      await page.keyboard.press('Enter')
      await expect(box).toHaveAttribute('aria-expanded', 'false')
      expect(requests).toEqual([])
      await save(page).click()
      await expect.poll(() => requests.length).toBe(1)
      expect(requests[0]).toMatchObject({ reader: 'han' })
    })

    test('a select finds a name in both forms of its marks, and with a keyboard that corrects', async ({ page, browserName }) => {
      await open(page, adapter, browserName)
      const box = combo(page, 'Reader')
      await box.click()
      for (const [query, found] of [['Nguyễn', 2], ['Nguyễn'.normalize('NFD'), 2], ['Đặng'.normalize('NFD'), 1], ['Thư viện', 1], ['công giáo', 1]] as const) {
        await box.fill(query)
        await expect(options(page), query).toHaveCount(found)
      }
      await box.fill('')
      await telex(page, 'Minh Vương')
      await expect(options(page)).toHaveText([NAME])
      await box.fill('Duong')
      await replaceWith(box, 'Đường')
      await expect(options(page)).toHaveText(['Đường Nguyễn Thị Minh Khai'])
    })

    test('an edited text stays open for the keys of the input method', async ({ page, browserName }) => {
      const { ime, settled } = await open(page, adapter, browserName)
      await page.getByRole('button', { name: 'Edit Shelf' }).click()
      const box = text(page, 'Shelf')
      await expect(box).toBeFocused()
      // Not the End key, which leaves the selection as it is in WebKit on macOS.
      await box.evaluate((el: HTMLInputElement) => el.setSelectionRange(8, 8))
      await ime.compose(' Công')
      await ime.key('Enter')
      await ime.key('Escape')
      await settled()
      await expect(box).toBeVisible()
      await expect(box).toHaveValue('Thư viện Công')
      expect(await page.evaluate(() => (window as unknown as Hooks).saved)).toEqual([])
      await ime.commit(' Công giáo')
      await page.keyboard.press('Enter')
      await expect.poll(() => page.evaluate(() => (window as unknown as Hooks).saved)).toEqual(['Thư viện Công giáo'])
    })

    test('a dialog stays open for the Escape of the input method', async ({ page, browserName }) => {
      const { ime, settled } = await open(page, adapter, browserName)
      await page.evaluate(() => (window as unknown as Hooks).show())
      const box = text(page, 'Inside')
      await box.click()
      await ime.compose('Hân')
      await ime.key('Escape')
      await settled()
      await expect(box).toBeVisible()
      await ime.commit('Hân')
      await expect(box).toHaveValue('Hân')
      await page.keyboard.press('Escape')
      await expect(box).toBeHidden()
    })

    if (TAGS.includes(adapter)) {
      test('a tag is made of finished text, and is not lost with the focus', async ({ page, browserName }) => {
        const { ime, requests, settled } = await open(page, adapter, browserName)
        await combo(page, 'Tags').click()
        await ime.compose('Hân')
        await ime.key('Enter')
        await settled()
        await expect(combo(page, 'Tags')).toHaveValue('Hân')
        await ime.commit('Hân')
        await page.keyboard.press('Enter')
        await expect(combo(page, 'Tags')).toHaveValue('')
        await telex(page, 'Quản lý')
        await page.keyboard.press('Enter')
        await ime.compose('Độc giả')
        await save(page).click()
        await expect.poll(() => requests.length).toBe(1)
        expect(requests[0]!.tags).toEqual(['Hân', 'Quản lý', 'Độc giả'])
      })
    }
  })
}

const SEARCHES = [['vue', 'Book'], ['vue', 'Author'], ['react', 'Book']] as const
for (const [adapter, name] of SEARCHES) {
  test.describe(`${adapter} asks the server: ${name}`, () => {
    test('for finished text only, once, and an answer in between chooses nothing', async ({ page, browserName }) => {
      const { ime, questions, requests, settled } = await open(page, adapter, browserName)
      const box = combo(page, name)
      await box.click()
      await page.keyboard.insertText('Ng')
      await expect.poll(() => questions.map((one) => one.text)).toEqual(['Ng'])
      for (const step of ['u', 'uy', 'uyê', 'uyễn']) await ime.compose(step)
      await questions[0]!.answer(['Nga', 'Ngân'])
      await settled()
      expect(questions).toHaveLength(1)
      // One wait, for the last step.
      expect(await pauses(page)).toBe(1)
      await expect(box).toHaveValue('Nguyễn')
      await ime.key('Enter')
      await expect(box).toHaveValue('Nguyễn')
      await ime.commit('uyễn')
      await expect.poll(() => questions.map((one) => one.text)).toEqual(['Ng', 'Nguyễn'])
      expect(await pauses(page)).toBe(0)
      // The options of the text before are still there: Enter must not take one of them.
      await page.keyboard.press('Enter')
      await expect(box).toHaveValue('Nguyễn')
      await questions[1]!.answer([NAME])
      await expect(options(page)).toHaveText([NAME])
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await expect(box).toHaveAttribute('aria-expanded', 'false')
      await save(page).click()
      await expect.poll(() => requests.length).toBeGreaterThan(0)
      expect(Object.values(requests.at(-1)!)).toContain('nguyễn-minh-vương')
    })

    // As Gboard does with every word, also an English one.
    test('at a pause in a word, once, and its answer can be chosen after the end', async ({ page, browserName }) => {
      const { ime, questions, requests, settled } = await open(page, adapter, browserName, true)
      const box = combo(page, name)
      await box.click()
      await ime.compose('heron')
      await expect.poll(() => questions.map((one) => one.text)).toEqual(['heron'])
      await questions[0]!.answer(['Grey heron'])
      await expect(options(page)).toHaveText(['Grey heron'])
      await ime.key('Enter')
      await settled()
      await expect(box).toHaveValue('heron')
      await expect(box).toHaveAttribute('aria-expanded', 'true')
      await ime.commit('heron')
      await settled()
      if (name === 'Author') await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await expect(box).toHaveAttribute('aria-expanded', 'false')
      expect(questions).toHaveLength(1)
      await save(page).click()
      await expect.poll(() => requests.length).toBeGreaterThan(0)
      expect(Object.values(requests.at(-1)!)).toContain('grey-heron')
    })

    test('and shows the answer of the last text when a keyboard corrects a word', async ({ page, browserName }) => {
      const { questions, settled } = await open(page, adapter, browserName)
      await combo(page, name).click()
      await telex(page, 'Đặng Thị')
      await expect.poll(() => questions.at(-1)?.text).toBe('Đặng Thị')
      await settled()
      const asked = questions.length
      for (const one of [...questions].reverse()) await one.answer([`Found ${one.text}`])
      await expect(options(page)).toHaveText(['Found Đặng Thị'])
      await settled()
      await expect(options(page)).toHaveText(['Found Đặng Thị'])
      expect(questions).toHaveLength(asked)
    })
  })
}

for (const adapter of ['vue', 'react'] as const)
  test(`${adapter}: a word that was dropped before the answer offers nothing of the older search`, async ({ page, browserName }) => {
    const { ime, questions, settled } = await open(page, adapter, browserName, false, '&signal=none')
    const box = combo(page, 'Book')
    await box.click()
    await page.keyboard.insertText('he')
    await expect.poll(() => questions.length).toBe(1)
    await questions[0]!.answer(['Hemingway'])
    await expect(options(page)).toHaveText(['Hemingway'])
    await page.keyboard.insertText('r')
    await expect.poll(() => questions.length).toBe(2)
    await ime.compose('o')
    await ime.commit('')
    await settled()
    await expect(box).toHaveValue('her')
    await page.keyboard.press('Enter')
    await settled()
    expect(await page.evaluate(() => (window as unknown as Hooks).di.model().book)).toBeNull()
    await questions[1]!.answer(['Heron'])
    await expect(options(page)).toHaveText(['Heron'])
    await page.keyboard.press('Enter')
    await expect.poll(() => page.evaluate(() => (window as unknown as Hooks).di.model().book)).toBe('heron')
  })

// Not a key of the input method: the page sends, or a keyboard whose Enter does not end the word.
for (const how of ['Enter', 'requestSubmit()'])
  test(`vue: the auto-complete is sent as it is shown, also in the middle of a word (${how})`, async ({ page, browserName }) => {
    const { ime, requests } = await open(page, 'vue', browserName)
    await combo(page, 'Author').click()
    await ime.compose('Vuon')
    await ime.compose('Vuong')
    if (how === 'Enter') await page.keyboard.press('Enter')
    else await page.evaluate(() => document.querySelector('form')!.requestSubmit())
    await expect.poll(() => requests.length).toBe(1)
    expect(requests[0]).toMatchObject({ author: 'Vuong' })
  })

test('blade tells the page finished text only, once', async ({ page, browserName }) => {
  const { ime, settled } = await open(page, 'blade', browserName)
  await combo(page, 'Author').click()
  for (const step of STEPS) await ime.compose(step)
  await settled()
  expect(await page.evaluate(() => (window as unknown as Hooks).asked)).toEqual([])
  await ime.commit('Nguyễn')
  await settled()
  expect(await page.evaluate(() => (window as unknown as Hooks).asked)).toEqual(['Nguyễn'])
})

test('blade tells the page at a pause, once', async ({ page, browserName }) => {
  const { ime, settled } = await open(page, 'blade', browserName, true)
  const asked = () => page.evaluate(() => (window as unknown as Hooks).asked)
  await combo(page, 'Author').click()
  await ime.compose('heron')
  await expect.poll(asked).toEqual(['heron'])
  await ime.commit('heron')
  await settled()
  expect(await asked()).toEqual(['heron'])
})
