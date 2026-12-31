import { spawn, type ChildProcess } from 'node:child_process'
import { createServer } from 'node:net'
import path from 'node:path'
import { chromium, expect, test, type Locator, type Page } from '@playwright/test'

// The forms of the Blade package against a real Laravel application (packages/blade/tests/Laravel): how many requests arrive, what is in them, and
// what the page shows after a refused one. Build packages/alpine first; it runs with `gate:blade-forms`.

// A trace (on CI) takes a snapshot of the page after each step, and that waits for the answer to the first submit: the second one would come too late.
test.use({ trace: 'off' })

let server: ChildProcess
let base = ''

test.beforeAll(async () => {
  const port = await new Promise<number>((resolve) => {
    const probe = createServer().listen(0, '127.0.0.1', () => {
      const { port } = probe.address() as { port: number }
      probe.close(() => resolve(port))
    })
  })
  base = `http://127.0.0.1:${port}`
  // More than one worker: a second request has to be able to arrive while the first one is answered.
  server = spawn('php', ['-S', `127.0.0.1:${port}`, path.resolve(import.meta.dirname, '../../blade/tests/Laravel/index.php')], { env: { ...process.env, PHP_CLI_SERVER_WORKERS: '4' }, stdio: 'ignore', detached: true })
  await expect.poll(() => fetch(`${base}/reviews`).then((answer) => answer.status, () => 0), { timeout: 20_000 }).toBe(200)
})
// The workers are processes of their own: the whole group stops.
test.afterAll(() => void (server?.pid && process.kill(-server.pid, 'SIGTERM')))

let run = ''
const sent = async () => (await (await fetch(`${base}/sent/${run}`)).json()) as string[]
/** What the server has written down, once nothing more is on its way. */
async function requests(page: Page) {
  await expect.poll(async () => (await sent()).length).toBeGreaterThan(0)
  await page.waitForTimeout(900)
  return sent()
}
async function open(page: Page, answer = 'page') {
  run = `r${Date.now()}${Math.floor(Math.random() * 1e6)}`
  await page.goto(`${base}/send-once?run=${run}&answer=${answer}`)
  // The scripts have run: Alpine takes its marks away.
  await page.waitForFunction(() => 'Alpine' in window && document.querySelector('[x-data]') !== null)
  await page.waitForTimeout(100)
}
test.afterEach(async () => void (run && (await fetch(`${base}/sent/${run}`, { method: 'DELETE' }))))

const form = (page: Page, name: string) => page.getByRole('form', { name, exact: true })
const press = (page: Page, name: string, button: string) => form(page, name).getByRole('button', { name: button, exact: true })

/** Press with the mouse itself: a click of a locator waits for the page that the first press asked for. */
async function hit(page: Page, target: Locator) {
  const { x, y, width, height } = (await target.boundingBox())!
  return () => page.mouse.click(x + width / 2, y + height / 2)
}
/** As far apart as the two presses of a double click: Chromium drops the first of two submits that come in one moment by itself. */
const pause = (page: Page) => page.waitForTimeout(120)

/** Two submits by the person or the page, and the buttons they use. */
const ways: Record<string, { act: (page: Page, name: string) => Promise<unknown>; buttons: [string, string] }> = {
  'a double click': {
    buttons: ['publish', 'publish'],
    act: async (page, name) => {
      const publish = await hit(page, press(page, name, 'Publish'))
      await publish()
      await pause(page)
      await publish()
    },
  },
  'a click, then Enter': {
    buttons: ['publish', 'draft'],
    act: async (page, name) => {
      const [publish, title] = [await hit(page, press(page, name, 'Publish')), await hit(page, form(page, name).getByRole('textbox'))]
      await publish()
      await pause(page)
      // Into the field first: WebKit gives a pressed button no focus.
      await title()
      await page.keyboard.press('Enter')
    },
  },
  'Enter, then a click': {
    buttons: ['draft', 'publish'],
    act: async (page, name) => {
      const publish = await hit(page, press(page, name, 'Publish'))
      await form(page, name).getByRole('textbox').focus()
      await page.keyboard.press('Enter')
      await pause(page)
      await publish()
    },
  },
  'two buttons': {
    buttons: ['publish', 'draft'],
    act: async (page, name) => {
      const [publish, draft] = [await hit(page, press(page, name, 'Publish')), await hit(page, press(page, name, 'Draft'))]
      await publish()
      await pause(page)
      await draft()
    },
  },
  requestSubmit: {
    buttons: ['publish', 'draft'],
    act: (page, name) =>
      form(page, name).evaluate((el: HTMLFormElement) => {
        const button = (value: string) => el.querySelector<HTMLButtonElement>(`button[value="${value}"]`)
        el.requestSubmit(button('publish'))
        setTimeout(() => el.requestSubmit(button('draft')), 120)
      }),
  },
}
for (const [way, { act, buttons }] of Object.entries(ways)) {
  test(`${way}: two requests without send-once, one with it, from the button that came first`, async ({ page }) => {
    await open(page)
    await act(page, 'plain')
    expect(await requests(page)).toEqual(buttons.map((button) => `plain:${button}`))
    await open(page)
    await act(page, 'once')
    expect(await requests(page)).toEqual([`once:${buttons[0]}`])
  })
}

test('send-once counts a submit by a button with formnovalidate, and neither stops nor counts form.submit()', async ({ page }) => {
  // In the same moment as the press: the first request replaces the page.
  const both = (second: 'button' | 'script') =>
    form(page, 'once').evaluate((el: HTMLFormElement, second) => {
      const [publish, draft] = ['publish', 'draft'].map((value) => el.querySelector<HTMLButtonElement>(`button[value="${value}"]`)!)
      publish!.formNoValidate = true
      el.requestSubmit(publish)
      setTimeout(() => (second === 'button' ? el.requestSubmit(draft) : HTMLFormElement.prototype.submit.call(el)), 120)
    }, second)
  await open(page)
  await both('button')
  expect(await requests(page)).toEqual(['once:publish'])
  await open(page)
  await both('script')
  expect(await requests(page)).toEqual(['once:publish', 'once:'])
})

test('a refused field and a prevented submit do not hold the form, and one form does not hold another', async ({ page }) => {
  await open(page)
  const title = form(page, 'once').getByRole('textbox')
  await title.fill('')
  await press(page, 'once', 'Publish').click()
  await title.fill('Oven')
  await page.evaluate(() => window.addEventListener('submit', (event) => event.preventDefault(), { once: true }))
  await press(page, 'once', 'Publish').click()
  expect(await sent()).toEqual([])
  const [first, second] = [await hit(page, press(page, 'once', 'Draft')), await hit(page, press(page, 'other', 'Draft'))]
  await first()
  await pause(page)
  await second()
  expect((await requests(page)).sort()).toEqual(['once:draft', 'other:draft'])
})

test('an answer without a page opens the form after the given time, and an answer in a frame when it is there', async ({ page }) => {
  await open(page, 'nothing')
  await press(page, 'timed', 'Publish').dblclick()
  await page.waitForTimeout(700)
  await press(page, 'timed', 'Publish').click()
  expect(await requests(page)).toEqual(['timed:publish', 'timed:publish'])

  await open(page)
  const preview = await hit(page, press(page, 'once', 'Preview'))
  await preview()
  await pause(page)
  await preview()
  await expect(form(page, 'once')).toHaveAttribute('data-sending', '')
  await expect(form(page, 'once')).not.toHaveAttribute('data-sending')
  await press(page, 'once', 'Preview').click()
  expect(await requests(page)).toEqual(['once:tab', 'once:tab'])
})

test('a form that the page sends itself is held until its request has failed', async ({ page }) => {
  await open(page)
  await press(page, 'fetch', 'Save').dblclick()
  await expect(form(page, 'fetch')).toHaveAttribute('data-sending', '')
  await expect(form(page, 'fetch').getByRole('status')).toHaveText('1')
  await expect(form(page, 'fetch')).not.toHaveAttribute('data-sending')
  expect(await sent()).toEqual(['fetch:save'])
  await press(page, 'fetch', 'Save').click()
  await expect(form(page, 'fetch').getByRole('status')).toHaveText('2')
  expect(await sent()).toEqual(['fetch:save', 'fetch:save'])
})

test('a person who stays on the page after all can send the form', async ({ page }) => {
  await open(page)
  await page.evaluate(() => window.addEventListener('beforeunload', (event) => event.preventDefault()))
  let answers = 0
  page.on('dialog', (dialog) => void (++answers === 1 ? dialog.dismiss() : dialog.accept()))
  await form(page, 'once').getByRole('textbox').fill('Typed')
  const publish = await hit(page, press(page, 'once', 'Publish'))
  await publish()
  await expect.poll(() => answers).toBe(1)
  await pause(page)
  expect(await sent()).toEqual([])
  await expect(form(page, 'once')).not.toHaveAttribute('data-sending')
  await publish()
  expect(await requests(page)).toEqual(['once:publish'])
})

test('without JavaScript the form posts as every form', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  run = `n${Date.now()}`
  await page.goto(`${base}/send-once?run=${run}`)
  await press(page, 'once', 'Publish').click()
  expect(await requests(page)).toEqual(['once:publish'])
  await context.close()
})

test('back from the cache of the browser the form can be sent again', async ({ browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium keeps a page under Playwright')
  // The headless shell never keeps a page; the full browser does when it is let.
  const browser = await chromium.launch({ channel: 'chromium', ignoreDefaultArgs: ['--disable-back-forward-cache'] })
  try {
    const page = await browser.newPage()
    await open(page)
    await page.evaluate(() => {
      window.addEventListener('pageshow', (event) => ((window as unknown as { kept: boolean }).kept = event.persisted))
    })
    await press(page, 'once', 'Publish').click()
    await expect(page.getByText('Sent')).toBeVisible()
    await page.goBack({ waitUntil: 'commit' })
    await expect.poll(() => page.evaluate(() => (window as unknown as { kept?: boolean }).kept)).toBe(true)
    await press(page, 'once', 'Draft').click()
    expect(await requests(page)).toEqual(['once:publish', 'once:draft'])
  } finally {
    await browser.close()
  }
})

test('back without the cache of the browser the form has what was typed, and can be sent again, once', async ({ page }) => {
  await open(page)
  await form(page, 'once').getByRole('textbox').fill('Typed')
  await press(page, 'once', 'Publish').click()
  await expect(page.getByText('Sent')).toBeVisible()
  await page.goBack()
  await page.waitForFunction(() => 'Alpine' in window && document.readyState === 'complete')
  await page.waitForTimeout(200)
  await expect(form(page, 'once').getByRole('textbox')).toHaveValue('Typed')
  await expect(form(page, 'once')).not.toHaveAttribute('data-sending')
  const draft = await hit(page, press(page, 'once', 'Draft'))
  await draft()
  await pause(page)
  await draft()
  expect(await requests(page)).toEqual(['once:publish', 'once:draft'])
})

test('after a refused request only its row shows the error and the old input', async ({ page }) => {
  await page.goto(`${base}/reviews`)
  const row = (title: string) => page.getByRole('form', { name: `Reject ${title}`, exact: true })
  await row('Second fridge').getByRole('textbox').fill('No')
  await row('Second fridge').getByLabel('owner').uncheck()
  await row('Second fridge').getByRole('button', { name: 'Reject' }).click()

  await expect(row('Second fridge').getByRole('textbox')).toHaveValue('No')
  await expect(row('Second fridge').getByRole('textbox')).toHaveAccessibleDescription(/at least 10/)
  await expect(row('Second fridge').getByLabel('owner')).not.toBeChecked()
  await expect(row('New oven').getByRole('textbox')).toHaveValue('Too expensive')
  await expect(row('<b>Knives</b>').getByLabel('owner')).toBeChecked()
  await expect(page.getByRole('alert')).toHaveCount(1)
})

test('a dialog that is open after a reload gives the focus to the button of its row', async ({ page }) => {
  await page.goto(`${base}/reviews`)
  await page.getByRole('button', { name: 'Reject in a dialog' }).nth(1).click()
  const dialog = page.getByRole('dialog', { name: 'Reject Second fridge' })
  await dialog.getByRole('textbox').fill('No')
  await dialog.getByRole('button', { name: 'OK' }).click()
  await page.waitForLoadState()
  await expect(dialog.getByRole('alert')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await page.waitForTimeout(200)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(page.locator('#open-2')).toBeFocused()
})

test.describe('a listener of the page under the name of one of the component', () => {
  const log = (page: Page) => page.evaluate(() => [...(window as unknown as { Alpine: { store: (name: string) => string[] } }).Alpine.store('log')])
  const forget = (page: Page) => page.evaluate(() => void ((window as unknown as { Alpine: { store: (name: string) => string[] } }).Alpine.store('log').length = 0))

  test.beforeEach(async ({ page }) => {
    await page.goto(`${base}/listeners`)
    await page.waitForFunction(() => 'Alpine' in window && document.querySelector('[x-data]') !== null)
    await expect.poll(() => log(page)).toEqual(['ready'])
    await forget(page)
  })

  for (const [button, name] of [['Rename', 'Rename the list'], ['Filters', 'Filters']] as const) {
    test(`${button}: the dialog opens, and the page hears it once, also the second time`, async ({ page }) => {
      const id = button.toLowerCase()
      const dialog = page.getByRole('dialog', { name })
      for (let round = 0; round < 2; round++) {
        await forget(page)
        await page.getByRole('button', { name: button, exact: true }).click()
        await expect(dialog).toBeVisible()
        await expect(page.locator('dialog[open]')).toHaveCount(1)
        expect((await log(page)).filter((line) => line !== 'any')).toEqual([`open ${id}`])
        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
        await expect(page.getByRole('button', { name: button, exact: true })).toBeFocused()
      }
    })
  }

  test('both spellings of the name on one dialog, and `ispa-cancel` can still be prevented', async ({ page }) => {
    await page.getByRole('button', { name: 'Archive' }).click()
    const dialog = page.getByRole('dialog', { name: 'Archive the list' })
    await expect(dialog).toBeVisible()
    expect((await log(page)).sort()).toEqual(['any', 'open archive'])
    await page.evaluate(() => (window as unknown as { Alpine: { store: (name: string, value: unknown) => void } }).Alpine.store('keep', true))
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeVisible()
    await page.evaluate(() => (window as unknown as { Alpine: { store: (name: string, value: unknown) => void } }).Alpine.store('keep', false))
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await expect(dialog).toBeHidden()
  })

  test('a click in the modal reaches the page once, and the button still closes', async ({ page }) => {
    await page.getByRole('button', { name: 'Rename' }).click()
    await forget(page)
    await page.getByRole('dialog').getByRole('textbox').click()
    expect(await log(page)).toEqual(['click rename'])
    await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
    await expect(page.getByRole('dialog')).toBeHidden()
  })

  test('the toggle button, the search field and the box that is half ticked keep their own work', async ({ page }) => {
    const like = page.getByRole('button', { name: 'Like' })
    await like.click()
    await expect(like).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('textbox', { name: 'Search' }).fill('abc')
    await expect(page.locator('.i-input')).toContainText('3')
    const all = page.getByRole('checkbox')
    await all.click()
    await expect(all).not.toHaveAttribute('aria-checked', 'mixed')
    expect(await log(page)).toEqual(['like', 'input abc', 'all'])
  })
})
