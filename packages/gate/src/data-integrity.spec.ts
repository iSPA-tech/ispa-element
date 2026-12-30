import { expect, test, type Page, type Route } from '@playwright/test'

// What a form sends when the person did not finish, was too fast, or an answer came late. Real components in real forms, driven through the page; the
// test is the server, so it decides when an answer comes and in which order. The pages are in apps/docs/src/data-integrity; the Astro ones are in
// packages/astro/test/behaviour. The groups A to J are those of the goal, K to O came out of its audit; `NOT_COVERED` below says which adapter runs which, and why not.

type Adapter = 'vue' | 'react' | 'svelte' | 'html' | 'blade' | 'astro'
const ADAPTERS: Adapter[] = ['vue', 'react', 'svelte', 'html', 'blade', 'astro']
const urlOf = (adapter: Adapter, name: string, query = '') =>
  adapter === 'blade' ? `/blade/data-integrity/${name}.html${query}`
  : adapter === 'astro' ? `/astro-behaviour/data-integrity-${name}.html${query}`
  : `/data-integrity.html?page=${adapter}-${name}${query.replace('?', '&')}`

type Group = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'F again' | 'G' | 'G told' | 'H' | 'I reset' | 'I clear' | 'I reopen' | 'J' | 'K' | 'L' | 'L colour' | 'M' | 'N' | 'O'
/** Where an adapter does not run a group: the reason. Every other cell runs. */
const RENDERED = 'the page is rendered once: nothing gives the select other options later'
const OWN_SEARCH = 'the select filters its own options and has no server search'
const SAME = 'the tags, their script and the native controls are those of html, which runs it; A, B, F, I and J prove that the rendered markup starts them'
const others = (runs: Adapter[], why: string) => Object.fromEntries(ADAPTERS.filter((one) => !runs.includes(one)).map((one) => [one, why]))
const NOT_COVERED: Record<Group, Partial<Record<Adapter, string>>> = {
  A: {}, B: {}, F: {}, 'I reset': {}, J: {},
  C: others(['vue'], 'only the Vue form has rules that wait: here the browser or the server checks'),
  D: { svelte: OWN_SEARCH, html: OWN_SEARCH, blade: RENDERED, astro: RENDERED },
  E: { svelte: OWN_SEARCH, html: OWN_SEARCH, blade: RENDERED, astro: RENDERED },
  'F again': { blade: 'the page has no script that hears the answer: a form that is sent once is opened again by its own time limit, which the tests of the package have' },
  G: { astro: SAME },
  'G told': { astro: SAME, blade: 'the server says what is missing: the case after it, with its answer, is in place of this one' },
  H: { astro: SAME },
  'I reopen': { html: 'a script of the page writes the record into native fields: nothing of ours holds it', blade: 'the server renders the record of each dialog', astro: 'as html' },
  'I clear': others(['blade'], 'the page holds the values itself, and its handler is all there is'),
  K: { ...others(['vue', 'blade'], 'no upload; the keys are in O'), vue: 'the list with its states is in the model of the page, which decides; the keys are in O' },
  L: { ...others(['vue', 'react'], 'a native number field, which the browser checks'), blade: 'in the tests of the package' },
  'L colour': { ...others(['vue'], 'no colour field'), blade: 'the box posts what it shows, and the server checks it' },
  M: { ...others(['vue'], 'no upload'), blade: 'no check before the upload' },
  N: { ...others(['vue'], 'no sortable list'), blade: 'the list is in the markup: no page data changes it' },
  O: { html: 'the page writes every node and option with its box: nothing is loaded later', astro: 'as html', blade: 'in K; its chips are native boxes of the server' },
}
const running = (group: Group) => ADAPTERS.filter((adapter) => !NOT_COVERED[group][adapter])

type Values = Record<string, unknown>
type Submit = { form: string; submitter: string | null; formData: Array<[string, string]>; model: Values | null; stopped: boolean }
type Request = { values: Values; answer: (status?: number, body?: unknown) => Promise<void> }

/** The values of a form that the browser sent: a name that comes twice is a list, and the `T` of a native date input is a space. */
const listed = (entries: Iterable<[string, string]>): Values => {
  const values: Record<string, string | string[]> = {}
  for (const [name, value] of entries) {
    const key = name.replace(/\[\d*\]$/, '')
    if (key.startsWith('_')) continue
    const [, list, index, part] = /^(\w+)\[(\d+)\]\[(\w+)\]$/.exec(name) ?? []
    if (list) {
      const all = ((values[list] as unknown as Values[]) ??= [] as never)
      ;(all[Number(index)] ??= {})[part!] = value
      continue
    }
    const text = value.replace(/^(\d{4}-\d\d-\d\d)T/, '$1 ')
    values[key] = key in values || key !== name ? [...([] as string[]).concat(values[key] ?? []), text] : text
  }
  return values
}

/** Opens a page. Every request waits until the test answers it. */
async function open(page: Page, adapter: Adapter, name: string, query = '') {
  const requests: Request[] = []
  /** The questions of a search or a check, by their text. */
  const questions: Array<{ text: string; answer: (body: unknown) => Promise<void> }> = []
  await page.route('**/data-integrity-search*', (route) => void questions.push({ text: new URL(route.request().url()).searchParams.get('q')!, answer: (json) => route.fulfill({ json }) }))
  await page.route('**/data-integrity-sent*', (route: Route) => {
    const body = route.request().postData() ?? ''
    requests.push({
      values: body.startsWith('{') ? (JSON.parse(body) as Values) : listed(new URLSearchParams(body)),
      answer: (status = 200, answer = {}) => route.fulfill({ status, json: answer }),
    })
  })
  await page.goto(urlOf(adapter, name, query))
  if (['blade', 'astro'].includes(adapter)) await page.waitForFunction(() => 'di' in window)
  else await expect(page.locator('html[data-ready]')).toBeAttached()
  const submits = () => page.evaluate(() => (window as unknown as { di: { submits: () => Submit[] } }).di.submits())
  const model = () => page.evaluate(() => (window as unknown as { di: { model: () => Values | null } }).di.model())
  /** Everything a press started has run: two frames and a task. A request that the page has made by then is counted by the ping behind it. */
  const settled = async () => {
    await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done)))))
    await page.evaluate(() => fetch('/data-integrity.html', { method: 'HEAD' }).then(() => undefined))
  }
  /** A form that the browser sends again takes the place of its first request, which may then never leave: the submits are counted too. */
  const passed = async () => (await submits()).filter((one) => !one.stopped).length
  // The page of a framework sends the values itself and holds the browser back each time: a form that the browser sent as well would leave the page.
  const byBrowser = (count: number) => (['html', 'blade', 'astro'].includes(adapter) ? count : 0)
  return {
    requests, questions, submits, model, settled,
    /** The question for a text, once it has been asked. `after`: how many questions there were before, when the same text can be among them. */
    async asked(text: string, after = 0) {
      await expect.poll(() => questions.slice(after).map((one) => one.text), { message: 'questions' }).toContain(text)
      return questions.filter((one) => one.text === text).at(-1)!
    },
    /** The one request there is, or the last of `count`. */
    async sent(count = 1): Promise<Request> {
      await expect.poll(() => requests.length, { message: 'requests' }).toBe(count)
      await settled()
      expect(requests.length, 'requests').toBe(count)
      expect(await passed(), 'submits that the browser sent').toBe(byBrowser(count))
      return requests[count - 1]!
    },
    async notSent(count = 0) {
      await settled()
      expect(requests.map((one) => one.values), 'requests').toHaveLength(count)
      expect(await passed(), 'submits that the browser sent').toBe(byBrowser(count))
    },
  }
}

// A press that finds its button covered fails soon.
test.use({ actionTimeout: 5000 })
// No page of this spec may raise an error of its own.
const pageErrors = new WeakMap<Page, string[]>()
test.beforeEach(({ page }) => {
  const errors: string[] = []
  pageErrors.set(page, errors)
  page.on('pageerror', (error) => errors.push(error.message))
})
test.afterEach(({ page }) => expect(pageErrors.get(page)).toEqual([]))

const field = (page: Page, name: string) => (['combobox', 'textbox', 'spinbutton'] as const).map((role) => page.getByRole(role, { name, exact: true })).reduce((all, one) => all.or(one)).first()
const save = (page: Page) => page.getByRole('button', { name: 'Save', exact: true })

/** Selects what the field shows and types over it, as a person does. */
async function typeOver(page: Page, name: string, text: string) {
  await field(page, name).click()
  await field(page, name).press('ControlOrMeta+a')
  await page.keyboard.type(text)
}

/** The ways a form is sent while the focus is still in a field. */
const WAYS: Record<string, (page: Page) => Promise<void>> = {
  'a press of Save': (page) => save(page).click(),
  'requestSubmit()': (page) => page.evaluate(() => document.querySelector('form')!.requestSubmit()),
  'Enter in the title': async (page) => {
    await page.getByLabel('Title').focus()
    await page.keyboard.press('Enter')
  },
}

/** What a person is told at a field: the message it is described by, or that of the browser. */
const reason = (page: Page, name: string) =>
  field(page, name).evaluate((el: HTMLInputElement) =>
    [...(el.getAttribute('aria-describedby') ?? '').split(' ').map((id) => (id && document.getElementById(id)?.textContent) || ''), el.validationMessage].join(' ').trim(),
  )

// --- A. Text that is no value is not sent as the value before it -----------------------------------------------------------------------------------

const LOAN = { title: 'Loan', due: '2026-01-15', period: ['2026-01-10 08:00', '2026-01-20 17:00'], at: '09:00' }
const WRONG = [
  { name: 'a day that does not exist', field: 'Due', text: '31/02/2027', right: '28/02/2027', value: { due: '2027-02-28' } },
  { name: 'an hour that does not exist', field: 'At', text: '25:10', right: '15:10', value: { at: '15:10' } },
  { name: 'a wrong end of a range', field: 'End date', text: '31/02/2027 10:00', right: '28/02/2027 10:00', value: { period: ['2026-01-10 08:00', '2027-02-28 10:00'] } },
]
for (const adapter of running('A'))
  test.describe(`A ${adapter}`, () => {
    test(`A ${adapter}: an untouched form sends what it was given`, async ({ page }) => {
      const form = await open(page, adapter, 'fields')
      await save(page).click()
      expect((await form.sent()).values).toEqual(LOAN)
    })
    for (const wrong of WRONG)
      for (const [way, submit] of Object.entries(WAYS))
        test(`A ${adapter}: ${wrong.name}, then ${way}, sends nothing and says why`, async ({ page }) => {
          const form = await open(page, adapter, 'fields')
          await typeOver(page, wrong.field, wrong.text)
          await submit(page)
          await form.notSent()
          await expect(field(page, wrong.field), 'the text stays, to be corrected').toHaveValue(wrong.text)
          expect(await reason(page, wrong.field), 'the reason').not.toBe('')
          // Corrected, the form sends the new value.
          await typeOver(page, wrong.field, wrong.right)
          await submit(page)
          expect((await form.sent()).values).toEqual({ ...LOAN, ...wrong.value })
        })
  })

// --- B. A choice that is not finished is not dropped in silence ------------------------------------------------------------------------------------

const day = (page: Page, iso: string) => page.locator(`[data-date="${iso}"]:visible`).first()
for (const adapter of running('B'))
  test.describe(`B ${adapter}`, () => {
    for (const [way, submit] of Object.entries(WAYS)) {
      test(`B ${adapter}: two ends chosen in the panel without OK, then ${way}, sends the new range`, async ({ page }) => {
        const form = await open(page, adapter, 'fields')
        await field(page, 'Start date').click()
        await day(page, '2026-01-12').click()
        await day(page, '2026-01-14').click()
        await submit(page)
        const { period } = (await form.sent()).values as { period: string[] }
        expect(period.map((one) => one.slice(0, 10))).toEqual(['2026-01-12', '2026-01-14'])
      })
      test(`B ${adapter}: only the start chosen, then ${way}, sends nothing and says why`, async ({ page }) => {
        const form = await open(page, adapter, 'fields')
        await field(page, 'Start date').click()
        await day(page, '2026-01-12').click()
        await submit(page)
        await form.notSent()
        expect((await reason(page, 'Start date')) + (await reason(page, 'End date'))).not.toBe('')
      })
    }
    test(`B ${adapter}: Escape drops the choice on purpose, and the form sends the range before it`, async ({ page }) => {
      const form = await open(page, adapter, 'fields')
      await field(page, 'Start date').click()
      await day(page, '2026-01-12').click()
      await day(page, '2026-01-14').click()
      await page.keyboard.press('Escape')
      await save(page).click()
      expect((await form.sent()).values).toEqual(LOAN)
    })
  })

// --- J. The language and the time zone do not move a value -----------------------------------------------------------------------------------------

// In Beirut the clocks go forward at midnight: 29 March 2026 has no 00:00.
for (const timezoneId of ['UTC', 'Asia/Ho_Chi_Minh', 'America/New_York', 'Asia/Beirut'])
  test.describe(`J in ${timezoneId}`, () => {
    test.use({ timezoneId })
    for (const adapter of running('J'))
      test(`J ${adapter}: dates typed in ${timezoneId} are sent as typed`, async ({ page }) => {
        const form = await open(page, adapter, 'fields', adapter === 'blade' || adapter === 'astro' ? '' : '?locale=vi-VN')
        for (const [name, text] of [['Due', '29/03/2026'], ['End date', '29/03/2026 23:30'], ['At', '00:05']] as const) {
          await typeOver(page, name, text)
          await page.keyboard.press('Tab')
        }
        await save(page).click()
        const { values } = await form.sent()
        expect(values).toEqual({ ...LOAN, due: '2026-03-29', period: ['2026-01-10 08:00', '2026-03-29 23:30'], at: '00:05' })
      })
  })

// --- C. A check that has not answered ------------------------------------------------------------------------------------------------------------------

for (const adapter of running('C'))
  test.describe(`C ${adapter}`, () => {
    test(`C ${adapter}: nothing is sent before the check answers, and pressing again does not send twice`, async ({ page }) => {
      const form = await open(page, adapter, 'check')
      await save(page).click()
      const check = await form.asked('Dune')
      await save(page).click()
      await page.getByLabel('Title').press('Enter')
      await form.notSent()
      for (const one of form.questions) await one.answer({ taken: false })
      await check.answer({ taken: false }).catch(() => {})
      expect((await form.sent()).values).toEqual({ title: 'Dune' })
    })
    test(`C ${adapter}: a value typed while the check runs is checked itself, and no request has the one before it`, async ({ page }) => {
      const form = await open(page, adapter, 'check')
      await save(page).click()
      const before = await form.asked('Dune')
      await page.getByLabel('Title').fill('Emma')
      await before.answer({ taken: false })
      await form.settled()
      for (const one of form.requests) expect(one.values, 'the value that is on the screen').toEqual({ title: 'Emma' })
      if (!form.requests.length) {
        await save(page).click()
        await (await form.asked('Emma')).answer({ taken: false })
      }
      expect((await form.sent()).values).toEqual({ title: 'Emma' })
    })
    test(`C ${adapter}: a refusal for the value before does not stand at the new one`, async ({ page }) => {
      const form = await open(page, adapter, 'check')
      await save(page).click()
      const before = await form.asked('Dune')
      await page.getByLabel('Title').fill('Emma')
      await page.getByLabel('Title').press('Tab')
      await (await form.asked('Emma')).answer({ taken: false })
      await before.answer({ taken: true })
      await form.settled()
      await expect(page.getByText('Taken')).toHaveCount(0)
    })
  })

// --- D and E. The answers of a search ------------------------------------------------------------------------------------------------------------------

const row = (page: Page, name: string) => page.getByRole('option', { name, exact: true })
const chosen = (values: Values) => values.book || null

for (const adapter of running('D'))
  test.describe(`D ${adapter}`, () => {
    test(`D ${adapter}: the answer of an older search that comes last does not replace the list`, async ({ page }) => {
      const form = await open(page, adapter, 'search')
      await typeOver(page, 'Book', 'dune m')
      const older = await form.asked('dune m')
      await typeOver(page, 'Book', 'emma')
      await (await form.asked('emma')).answer(['Emma'])
      await expect(row(page, 'Emma')).toBeVisible()
      await older.answer(['Dune Messiah'])
      await form.settled()
      await expect(row(page, 'Dune Messiah')).toHaveCount(0)
      await row(page, 'Emma').click()
      await save(page).click()
      expect(chosen((await form.sent()).values)).toBe('emma')
    })
    test(`D ${adapter}: a book that was chosen stays chosen while another search brings other books`, async ({ page }) => {
      const form = await open(page, adapter, 'search')
      await typeOver(page, 'Book', 'emma')
      await (await form.asked('emma')).answer(['Emma'])
      await row(page, 'Emma').click()
      await typeOver(page, 'Book', 'dune')
      await (await form.asked('dune')).answer(['Dune', 'Dune Messiah'])
      await expect(row(page, 'Dune')).toBeVisible()
      await page.keyboard.press('Escape')
      await save(page).click()
      expect(chosen((await form.sent()).values)).toBe('emma')
    })
  })

for (const adapter of running('E'))
  test.describe(`E ${adapter}`, () => {
    for (const [first, found, second] of [['emma', 'Emma', 'dune'], ['dune m', 'Dune Messiah', 'dune']] as const)
      test(`E ${adapter}: "${first}", then "${second}" and Enter before the answer, does not choose ${found}`, async ({ page }) => {
        const form = await open(page, adapter, 'search')
        await typeOver(page, 'Book', first)
        await (await form.asked(first)).answer([found])
        await expect(row(page, found)).toBeVisible()
        await field(page, 'Book').press('ControlOrMeta+a')
        // On the way to "dune m" the page asked for "dune" too.
        const before = form.questions.length
        await page.keyboard.type(second)
        const later = await form.asked(second, before)
        await page.keyboard.press('Enter')
        await form.settled()
        const { book } = (await form.model()) ?? { book: await page.locator('select[name="book"]').inputValue() }
        expect(book || null, 'what Enter chose').toBeNull()
        await form.notSent()
        // The answer comes, and Enter chooses from it.
        await later.answer(['Dune', 'Dune Messiah'])
        if (!(await row(page, 'Dune').isVisible())) await field(page, 'Book').click()
        await expect(row(page, 'Dune')).toBeVisible()
        await row(page, 'Dune').click()
        await save(page).click()
        expect(chosen((await form.sent()).values)).toBe('dune')
      })
  })

// --- F and I. Sent once, and put back while the answer is on its way -----------------------------------------------------------------------------------

const BOOK = { title: 'Dune', copies: 0, lent: false, score: 20, shelf: 'b', due: '2026-01-15' }
/** A native form sends texts, and nothing for a box that is off. */
const typed = (values: Values): Values => ({
  ...values,
  copies: values.copies === '' || values.copies === null ? null : Number(values.copies),
  lent: ![undefined, false, 'false', '0', ''].includes(values.lent as string),
  ...('score' in values && { score: Number(values.score) }),
})
async function changeBook(page: Page) {
  await page.getByLabel('Title').fill('Emma')
  await page.getByRole('spinbutton', { name: 'Copies' }).fill('7')
  await page.getByRole('switch', { name: 'Lent' }).press('Space')
  await page.getByRole('slider', { name: 'Score' }).press('ArrowRight')
  await typeOver(page, 'Shelf', 'Shelf C')
  await page.keyboard.press('Enter')
  await typeOver(page, 'Due', '28/02/2027')
  await page.keyboard.press('Tab')
}
const CHANGED = { title: 'Emma', copies: 7, lent: true, score: 21, shelf: 'c', due: '2027-02-28' }

for (const adapter of running('F'))
  test.describe(`F ${adapter}`, () => {
    test(`F ${adapter}: two clicks, Enter and requestSubmit() while the answer is on its way send one request`, async ({ page }) => {
      const form = await open(page, adapter, 'book')
      await save(page).dblclick()
      const first = await form.sent()
      expect(typed(first.values), '0 and false are sent as they are').toEqual(BOOK)
      await page.getByLabel('Title').press('Enter')
      await page.evaluate(() => document.querySelector('form')!.requestSubmit())
      await form.notSent(1)
      if (!running('F again').includes(adapter)) return
      await first.answer()
      await expect(save(page)).not.toHaveAttribute('aria-busy', 'true')
      await save(page).click()
      await form.sent(2)
    })
    test(`F ${adapter}: Enter, then a click, send one request`, async ({ page }) => {
      const form = await open(page, adapter, 'book')
      await page.getByLabel('Title').press('Enter')
      await save(page).click({ force: true })
      await form.sent()
    })
  })

for (const adapter of running('I reset'))
  test.describe(`I ${adapter} reset`, () => {
    test(`I ${adapter}: every control sends what was changed`, async ({ page }) => {
      const form = await open(page, adapter, 'book')
      await changeBook(page)
      await save(page).click()
      expect(typed((await form.sent()).values)).toEqual(CHANGED)
    })
    test(`I ${adapter}: Reset while the answer is on its way puts every control back, and the next request has the first values`, async ({ page }) => {
      const form = await open(page, adapter, 'book')
      await changeBook(page)
      await save(page).click()
      const first = await form.sent()
      await page.getByRole('button', { name: 'Reset', exact: true }).click()
      await first.answer()
      await expect(save(page)).not.toHaveAttribute('aria-busy', 'true')
      // A control that a script draws follows the native fields in the next task.
      await form.settled()
      const shown = {
        title: await page.getByLabel('Title').inputValue(),
        copies: Number(await page.getByRole('spinbutton', { name: 'Copies' }).inputValue()),
        lent: await page.getByRole('switch', { name: 'Lent' }).isChecked(),
        score: Number(await page.getByRole('slider', { name: 'Score' }).evaluate((el) => (el as HTMLInputElement).value ?? el.getAttribute('aria-valuenow'))),
        shelf: (await field(page, 'Shelf').evaluate((el) => (el.getAttribute('aria-describedby') ?? '').split(' ').map((id) => document.getElementById(id)?.textContent?.trim() ?? '').join(' '))).trim().slice(-1).toLowerCase(),
        due: (await field(page, 'Due').inputValue()).split('/').reverse().join('-'),
      }
      expect(shown, 'what is shown').toEqual(BOOK)
      await save(page).click()
      expect(typed((await form.sent(2)).values), 'what is sent').toEqual(BOOK)
    })
  })

// The controls of Blade keep their value in Alpine and post it through hidden inputs, which a reset of the browser does not touch.
test('I blade: a reset puts every control back, in what it shows and in what it sends', async ({ page }) => {
  const form = await open(page, 'blade', 'every')
  const control = (name: string) => page.locator(`[data-control="${name}"]`)
  const names = await page.locator('[data-control]').evaluateAll((els) => els.map((el) => (el as HTMLElement).dataset.control!))
  const sends = () => page.evaluate(() => [...new FormData(document.querySelector('form')!)].map(([name, value]) => [name.replace(/\[.*$/, ''), value instanceof File ? value.name : value]))
  const now = async () => {
    const data = await sends()
    return Object.fromEntries(await Promise.all(names.map(async (name) => [name, { sends: data.filter(([key]) => key === name).map(([, value]) => value), shows: await control(name).ariaSnapshot() }])))
  }
  const type = async (field: ReturnType<Page['locator']>, text: string) => {
    await field.fill(text)
    await page.keyboard.press('Tab')
  }
  const combobox = (name: string, end = 0) => control(name).getByRole('combobox').nth(end)
  const pick = async (name: string, text: string) => {
    await combobox(name).click()
    await page.keyboard.type(text)
    await page.keyboard.press('Enter')
  }
  const change: Record<string, () => Promise<unknown>> = {
    input: () => type(control('input').getByRole('textbox'), 'newer'),
    textarea: () => type(control('textarea').getByRole('textbox'), 'newer'),
    number: () => type(control('number').getByRole('spinbutton'), '7'),
    checkbox: () => control('checkbox').getByRole('checkbox').check(),
    boxes: () => control('boxes').getByRole('checkbox', { name: 'Two' }).check(),
    radios: () => control('radios').getByRole('radio', { name: 'Two' }).check(),
    switch: () => control('switch').getByRole('switch').click(),
    select: () => pick('select', 'Two'),
    selects: () => pick('selects', 'Two').then(() => page.keyboard.press('Escape')),
    cascader: () => combobox('cascader').click().then(() => control('cascader').getByText('Hanoi', { exact: true }).last().click()),
    complete: () => type(combobox('complete'), 'newer'),
    slider: () => control('slider').getByRole('slider').press('ArrowRight'),
    rate: () => control('rate').getByRole('radio', { checked: true }).press('ArrowRight'),
    otp: () => type(control('otp').getByRole('textbox'), '3456'),
    color: () => type(control('color').getByPlaceholder('#000000'), '#778899'),
    chips: () => control('chips').getByRole('radio', { checked: true }).press('ArrowRight'),
    tree: () => control('tree').getByRole('treeitem', { name: 'Hanoi' }).last().press('Space'),
    date: () => type(combobox('date'), '28/02/2027'),
    range: () => type(combobox('range', 1), '25/01/2026'),
    time: () => type(combobox('time'), '10:10'),
    times: () => type(combobox('times', 1), '18:00'),
    upload: () => control('upload').locator('input[type="file"]').setInputFiles({ name: 'new.txt', mimeType: 'text/plain', buffer: Buffer.from('new') }),
    order: async () => {
      await control('order').getByRole('button').first().focus()
      for (const key of ['Space', 'ArrowDown', 'Space']) await page.keyboard.press(key)
    },
  }
  // Those whose value the page holds with `x-model`, where the markup has none or another one.
  const HELD = ['number', 'slider', 'complete', 'switch', 'date', 'time']
  for (const name of HELD) change[`held_${name}`] = () => ({
    number: () => type(control('held_number').getByRole('spinbutton'), '7'),
    slider: () => control('held_slider').getByRole('slider').press('ArrowRight'),
    complete: () => type(combobox('held_complete'), 'newer'),
    switch: () => control('held_switch').getByRole('switch').click(),
    date: () => type(combobox('held_date'), '28/02/2027'),
    time: () => type(combobox('held_time'), '10:10'),
  })[name]!()
  change.held_select = () => pick('held_select', 'Three')
  change.held_range = () => type(combobox('held_range', 1), '25/01/2026')
  change.held_times = () => type(combobox('held_times', 1), '18:00')
  expect(Object.keys(change).sort()).toEqual([...names].sort())
  const before = await now()
  expect(before.held_number!.sends, 'the page gave its values').toEqual(['5'])
  const reset = async () => {
    await page.getByRole('button', { name: 'Reset', exact: true }).click()
    await form.settled()
    const after = await now()
    for (const name of names) {
      expect.soft(after[name]!.sends, `${name} sends`).toEqual(before[name]!.sends)
      expect.soft(after[name]!.shows, `${name} shows`).toBe(before[name]!.shows)
    }
  }
  // Nobody has changed anything yet: the browser still puts its fields back to the markup.
  await reset()
  for (const name of names) await change[name]!()
  const between = await sends()
  for (const name of names) expect(between.filter(([key]) => key === name).map(([, value]) => value), `${name} was changed`).not.toEqual(before[name]!.sends)
  await reset()
})

for (const adapter of running('I clear'))
  for (const changed of [false, true])
    test(`I ${adapter}: a reset handler of the page that clears the filters wins${changed ? ', also when somebody has changed them' : ''}`, async ({ page }) => {
      const form = await open(page, adapter, 'filters')
      if (changed) {
        await page.getByRole('spinbutton', { name: 'Copies' }).fill('7')
        await typeOver(page, 'Due', '28/02/2027')
        await page.keyboard.press('Tab')
      }
      await page.getByRole('button', { name: 'Clear filters' }).click()
      await form.settled()
      await expect(page.getByRole('spinbutton', { name: 'Copies' })).toHaveValue('')
      await expect(field(page, 'Due')).toHaveValue('')
      await save(page).click()
      const { values } = await form.sent()
      expect({ ...typed(values), shelf: values.shelf || null, due: values.due || null }).toEqual({ copies: null, score: 0, shelf: null, due: null, lent: false })
    })

for (const adapter of running('I reopen'))
  test.describe(`I ${adapter} reopen`, () => {
    test(`I ${adapter}: the answer for a record that was closed changes nothing of the one that is open now`, async ({ page }) => {
      const form = await open(page, adapter, 'record-dialog')
      const call = (name: 'edit' | 'shut', id = 0) => page.evaluate(([fn, value]) => (window as unknown as Record<string, (id: number) => void>)[fn as string]!(value as number), [name, id] as const)
      await call('edit', 1)
      await page.getByLabel('Title').fill('Emma')
      await save(page).click()
      const first = await form.sent()
      expect(first.values).toMatchObject({ id: 1, title: 'Emma', copies: 1 })
      await call('shut')
      await expect(page.locator('dialog')).not.toBeVisible()
      await call('edit', 2)
      await expect(page.getByLabel('Title')).toHaveValue('Book 2')
      await first.answer(adapter === 'vue' ? 422 : 200, { errors: { title: ['Taken'] } })
      await form.settled()
      await expect(page.locator('dialog')).toBeVisible()
      await expect(page.getByText('Taken')).toHaveCount(0)
      await expect(page.getByLabel('Title')).toHaveValue('Book 2')
      await save(page).click()
      expect((await form.sent(2)).values).toMatchObject({ id: 2, title: 'Book 2', copies: 2 })
    })
  })

// --- G. Several forms with the same field names --------------------------------------------------------------------------------------------------------

const formNo = (page: Page, n: number) => page.getByRole('form', { name: `Form ${n}` })
/** Two elements with one id: a label or a message then belongs to the wrong field. */
const doubledIds = (page: Page) =>
  page.evaluate(() => {
    const ids = [...document.querySelectorAll('[id]')].map((el) => el.id)
    return ids.filter((id, i) => ids.indexOf(id) !== i)
  })

for (const adapter of running('G'))
  test.describe(`G ${adapter}`, () => {
    test(`G ${adapter}: a form sends its own values, and is not held back by the other one`, async ({ page }) => {
      const form = await open(page, adapter, 'two-forms')
      expect(await doubledIds(page)).toEqual([])
      await formNo(page, 2).getByLabel('Reason').fill('Changed')
      await formNo(page, 1).getByRole('radio', { name: 'Lost' }).check()
      await formNo(page, 1).getByRole('button', { name: 'Save' }).click()
      expect(typed((await form.sent()).values)).toEqual({ reason: 'First', copies: 1, kind: 'lost', lent: false })
      // The first still waits for its answer.
      await formNo(page, 2).getByRole('button', { name: 'Save' }).click()
      expect(typed((await form.sent(2)).values)).toEqual({ reason: 'Changed', copies: 2, kind: 'lost', lent: false })
    })
    if (running('G told').includes(adapter))
      test(`G ${adapter}: a missing value is told at the form that was sent, and only there`, async ({ page }) => {
        const form = await open(page, adapter, 'two-forms')
        await formNo(page, 2).getByRole('button', { name: 'Save' }).click()
        await form.notSent()
        await expect(formNo(page, 2).getByText('Say why').first()).toBeVisible()
        await expect(formNo(page, 1).getByText('Say why')).toHaveCount(0)
        await expect(formNo(page, 1).locator('[aria-invalid="true"]')).toHaveCount(0)
        await formNo(page, 1).getByRole('button', { name: 'Save' }).click()
        expect((await form.sent()).values).toMatchObject({ reason: 'First' })
      })
  })
test('G blade: after the server refused the first form, only that form shows the error and its old input', async ({ page }) => {
  const form = await open(page, 'blade', 'two-forms-refused')
  await expect(formNo(page, 1).getByText('Say more')).toBeVisible()
  await expect(formNo(page, 1).getByLabel('Reason')).toHaveValue('x')
  await expect(formNo(page, 2).getByLabel('Reason'), 'the second form keeps its own value').toHaveValue('Second')
  await expect(formNo(page, 2).getByText('Say more')).toHaveCount(0)
  expect(await doubledIds(page)).toEqual([])
  await formNo(page, 2).getByRole('button', { name: 'Save' }).click()
  expect(typed((await form.sent()).values)).toMatchObject({ reason: 'Second', copies: 2 })
})

// --- H. Rows that move ---------------------------------------------------------------------------------------------------------------------------------

const rowsOf = (values: Values) => (values.rows as Values[]).map((one) => ({ ...typed(one), id: Number(one.id) }))
for (const adapter of running('H'))
  test(`H ${adapter}: a row keeps its values when it moves and when another is removed`, async ({ page }) => {
    const form = await open(page, adapter, 'rows')
    const copies = (id: number) => page.getByRole('spinbutton', { name: `Copies ${id}` })
    await page.getByRole('switch', { name: 'Lent 2' }).press('Space')
    await typeOver(page, 'Shelf 2', 'Shelf C')
    await page.keyboard.press('Enter')
    await copies(2).fill('5')
    await page.getByRole('button', { name: 'Last first' }).click()
    await copies(1).fill('9')
    await save(page).click()
    const moved = [
      { id: 3, copies: 3, shelf: 'c', lent: false },
      { id: 1, copies: 9, shelf: 'a', lent: false },
      { id: 2, copies: 5, shelf: 'c', lent: true },
    ]
    const first = await form.sent()
    expect(rowsOf(first.values)).toEqual(moved)
    // Firefox drops a second submit into a frame while the first one has no answer, also of a plain form without a script.
    await first.answer()
    await form.settled()
    await page.getByRole('button', { name: 'Remove first' }).click()
    await typeOver(page, 'Shelf 1', 'Shelf B')
    await page.keyboard.press('Enter')
    await save(page).click()
    expect(rowsOf((await form.sent(2)).values)).toEqual([{ ...moved[1], shelf: 'b' }, moved[2]])
  })

// --- K. What is not there yet: a file that still goes up, a node that is not loaded ----------------------------------------------------------------------

for (const adapter of running('K'))
  test.describe(`K ${adapter}`, () => {
    const start = async (page: Page) => {
      const uploads: Route[] = []
      await page.route('**/data-integrity-up', (route) => void uploads.push(route))
      await page.route('**/data-integrity-nodes*', (route) => route.fulfill({ json: [{ key: 'a1', title: 'Write' }, { key: 'a2', title: 'Delete' }].map((node) => ({ ...node, isLeaf: true })) }))
      const form = await open(page, adapter, 'not-yet')
      const choose = async (name: string) => {
        const before = uploads.length
        await page.locator('input[type="file"]').setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(name) })
        await expect.poll(() => uploads.length).toBe(before + 1)
        return uploads[before]!
      }
      const reasonShown = page.locator('[data-part="error"]', { hasText: 'Still uploading' })
      return { form, choose, reasonShown }
    }

    for (const way of ['a press of Save', 'Enter in the title', 'requestSubmit() of a form with novalidate'])
      test(`K ${adapter}: a file still goes up, then ${way}, sends nothing and says why; the end of the upload opens the way`, async ({ page }) => {
        const { form, choose, reasonShown } = await start(page)
        if (way.endsWith('novalidate')) await page.evaluate(() => (document.querySelector('form')!.noValidate = true))
        const upload = await choose('new.txt')
        await (WAYS[way] ?? WAYS['requestSubmit()']!)(page)
        await form.notSent()
        await expect(reasonShown).toHaveText('Still uploading: new.txt. Wait until the upload is finished, or remove the file.')
        await expect(page.getByRole('button', { name: 'Choose a file' })).toBeFocused()
        await upload.fulfill({ json: { path: 'new-path' } })
        await expect(reasonShown).toHaveCount(0)
        // `send-once` did not count the refused ones.
        await save(page).click()
        expect((await form.sent()).values).toMatchObject({ files: ['new-path'] })
        await save(page).click()
        await form.notSent(1)
      })

    test(`K ${adapter}: a removed file opens the way, and one whose upload failed stays in the list and is not sent`, async ({ page }) => {
      const { form, choose, reasonShown } = await start(page)
      await choose('gone.txt')
      const failed = await choose('failed.txt')
      await save(page).click()
      await form.notSent()
      await page.getByRole('button', { name: 'Remove gone.txt' }).click()
      await expect(reasonShown).toContainText('Still uploading: failed.txt.')
      await failed.fulfill({ status: 500, body: '' })
      await expect(reasonShown).toHaveCount(0)
      await save(page).click()
      expect((await form.sent()).values.files).toBeUndefined()
      await expect(page.locator('[data-part="file"][data-status="error"]')).toContainText('failed.txt')
    })

    test(`K ${adapter}: a saved key whose node is not loaded is sent, until its node says otherwise`, async ({ page }) => {
      const { form } = await start(page)
      await page.getByRole('treeitem', { name: 'Pages' }).press('Space')
      const keys = () => page.evaluate(() => new FormData(document.querySelector('form')!).getAll('rights[]').sort())
      expect(await keys()).toEqual(['a1', 'b', 'c9'])
      await page.locator('[data-key="a"] [data-part="switcher"]').first().click()
      const node = page.getByRole('treeitem', { name: 'Write' })
      await expect(node).toHaveAttribute('aria-checked', 'true')
      await node.press('Space')
      await save(page).click()
      expect((await form.sent()).values).toMatchObject({ rights: ['c9', 'b'] })
    })
  })

test('K blade: without a script the saved keys that are not loaded are sent', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false })
  await page.goto(urlOf('blade', 'not-yet'))
  await expect(page.locator('input[name="rights[]"]:enabled')).toHaveCount(2)
  await page.close()
})

// --- L. A colour and a number that are still being typed -------------------------------------------------------------------------------------------------

for (const adapter of running('L'))
  test.describe(`L ${adapter}`, () => {
    const SHELF = { title: 'Shelf', color: '#112233', copies: 5 }
    for (const [way, submit] of Object.entries(WAYS)) {
      if (running('L colour').includes(adapter)) test(`L ${adapter}: a text that is no colour, then ${way}, sends nothing and says why`, async ({ page }) => {
        const form = await open(page, adapter, 'typing')
        await typeOver(page, 'Hex color code', 'zzz')
        await submit(page)
        await form.notSent()
        await expect(field(page, 'Hex color code')).toHaveValue('zzz')
        expect(await reason(page, 'Hex color code')).not.toBe('')
        await typeOver(page, 'Hex color code', '#ABC')
        await submit(page)
        expect((await form.sent()).values).toEqual({ ...SHELF, color: '#aabbcc' })
      })
      test(`L ${adapter}: a number under the limit, then ${way}, sends the number that is shown`, async ({ page }) => {
        const form = await open(page, adapter, 'typing')
        await typeOver(page, 'Copies', '3')
        await submit(page)
        expect((await form.sent()).values).toEqual(SHELF)
        await expect(page.getByRole('spinbutton', { name: 'Copies' })).toHaveValue(/^5(\.00)?$/)
      })
    }
    test(`L ${adapter}: a page that checks the form at every change does not rewrite what is being typed`, async ({ page }) => {
      const form = await open(page, adapter, 'typing')
      const copies = page.getByRole('spinbutton', { name: 'Copies' })
      await copies.click()
      await copies.press('ControlOrMeta+a')
      for (const key of ['7', '5']) {
        await page.keyboard.type(key)
        await form.settled()
      }
      await expect(copies).toHaveValue('75')
      await save(page).click()
      expect((await form.sent()).values).toEqual({ ...SHELF, copies: 75 })
    })
  })

// --- M. A file whose check answers late ------------------------------------------------------------------------------------------------------------------

for (const adapter of running('M'))
  test.describe(`M ${adapter}`, () => {
    const choose = async (page: Page, form: Awaited<ReturnType<typeof open>>, name: string) => {
      await page.locator('input[type="file"]').setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(name) })
      return form.asked(name)
    }
    test(`M ${adapter}: a file chosen first and checked last does not take the place of the newer one`, async ({ page }) => {
      const form = await open(page, adapter, 'files')
      const older = await choose(page, form, 'old.txt')
      await (await choose(page, form, 'new.txt')).answer({})
      await expect(page.getByText('new.txt')).toBeVisible()
      await older.answer({})
      await save(page).click()
      expect((await form.sent()).values).toEqual({ record: 'A', files: ['new.txt'] })
    })
    for (const [button, record, files] of [['Open B', 'B', ['b.txt']], ['Reset', 'A', []]] as const)
      test(`M ${adapter}: "${button}" while a file is checked: the file does not come into that list`, async ({ page }) => {
        const form = await open(page, adapter, 'files')
        const check = await choose(page, form, 'forA.txt')
        await page.getByRole('button', { name: button, exact: true }).click()
        await check.answer({})
        await form.settled()
        await save(page).click()
        expect((await form.sent()).values).toEqual({ record, files })
      })
    test(`M ${adapter}: a record whose files are null has none, and takes one`, async ({ page }) => {
      const form = await open(page, adapter, 'files')
      await page.getByRole('button', { name: 'Open B' }).click()
      await expect(page.getByText('b.txt')).toBeVisible()
      await page.getByRole('button', { name: 'Open C' }).click()
      await expect(page.locator('[data-part="file"]')).toHaveCount(0)
      await (await choose(page, form, 'c.txt')).answer({})
      await expect(page.getByText('c.txt')).toBeVisible()
      await save(page).click()
      expect((await form.sent()).values).toEqual({ record: 'C', files: ['c.txt'] })
    })
  })

// --- N. A list that the page changes itself --------------------------------------------------------------------------------------------------------------

for (const adapter of running('N'))
  test(`N ${adapter}: rows that the page adds, also while one is being moved, are all sent once`, async ({ page }) => {
    const form = await open(page, adapter, 'order')
    // The list is null before it is loaded.
    await page.getByRole('button', { name: 'Load' }).click()
    const add = (label: string) => page.getByRole('button', { name: `Add ${label}` }).evaluate((button: HTMLElement) => button.click())
    await add('New A')
    await add('New B')
    await expect(page.locator('[data-part="handle"]')).toHaveCount(4)
    await page.locator('[data-part="handle"]').first().focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('ArrowDown')
    await add('New C')
    await page.keyboard.press('Space')
    await expect(page.locator('[data-part="handle"]')).toHaveCount(5)
    await save(page).click()
    expect((await form.sent()).values).toEqual({ rows: ['Two', 'One', 'New A', 'New B', 'New C'] })
  })

// --- O. Saved keys that are not loaded yet ---------------------------------------------------------------------------------------------------------------

for (const adapter of running('O'))
  test(`O ${adapter}: a saved key whose node or option is not loaded stays, until its own box says otherwise`, async ({ page }) => {
    const form = await open(page, adapter, 'later')
    const pages = page.getByRole('treeitem', { name: 'Pages' })
    await pages.focus()
    await pages.press('Space')
    await page.getByText('Kind A', { exact: true }).click()
    await save(page).click()
    expect((await form.sent()).values).toEqual({ rights: ['a1', 'b'], kinds: ['later', 'a', 'b'] })
    const native = (await form.submits())[0]!.formData.filter(([name]) => name === 'kinds[]').map(([, value]) => value)
    expect(native, 'what a form without a script of the page posts').toEqual(['later', 'a', 'b'])
    const books = page.getByRole('treeitem', { name: 'Books' })
    await books.focus()
    await books.press('ArrowRight')
    const write = page.getByRole('treeitem', { name: 'Write' })
    await expect(write).toBeVisible()
    await write.focus()
    await write.press('Space')
    await save(page).click()
    expect((await form.sent(2)).values).toMatchObject({ rights: ['b'] })
  })
