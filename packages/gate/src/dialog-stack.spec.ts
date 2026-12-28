import { expect, test, type Page } from '@playwright/test'
import type { Name, StackWindow } from '../../../apps/docs/src/behaviour/dialog-stack.ts'

// Three dialogs on top of each other, closed in every order, and dialogs and action bars whose opener is not there to take the focus: where the
// focus is after each. Only a real browser has the top layer and the inert page. The pages are apps/docs/src/behaviour/dialog-stack* and packages/astro/test/behaviour/src/pages/dialog-stack.astro. It runs with
// `gate:stacked-modal`.

const pages: Record<string, string> = {
  vue: '/behaviour.html?page=vue-dialog-stack',
  react: '/behaviour.html?page=react-dialog-stack',
  svelte: '/behaviour.html?page=svelte-dialog-stack',
  html: '/behaviour.html?page=html-dialog-stack',
  blade: '/blade/behaviour/dialog-stack.html?page=blade',
  astro: '/astro-behaviour/dialog-stack.html?page=astro',
}

const pageErrors = new WeakMap<Page, string[]>()
test.beforeEach(({ page }) => {
  const errors: string[] = []
  pageErrors.set(page, errors)
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text())
  })
})
test.afterEach(({ page }) => expect(pageErrors.get(page)).toEqual([]))

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const dialog = (page: Page, name: Name) => page.getByRole('dialog', { name: `Dialog ${name.toUpperCase()}`, exact: true })
/** Everything that was on its way (a render, the `close` event, a frame) has arrived. */
const settle = (page: Page) => page.waitForTimeout(150)
/** Call these tools of the page one after the other, in one task. */
async function run(page: Page, ...calls: [keyof StackWindow, ...(Name | boolean)[]][]) {
  await page.evaluate((calls) => {
    const tools = window as unknown as Record<string, (...args: unknown[]) => void>
    for (const [name, ...args] of calls) tools[name]!(...args)
  }, calls)
  await settle(page)
}
/** Where the focus is, in words that a failure can show. */
const focused = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement
    if (!el || el === document.body) return 'nothing'
    if (el.matches('button')) return el.textContent!.trim()
    const dialog = el.closest('dialog')
    if (dialog) return `in ${dialog.querySelector('h2')!.textContent!.trim()}`
    return el.closest('section')?.getAttribute('aria-label') ?? el.localName
  })
async function open(page: Page, adapter: string, ...names: Name[]) {
  await page.goto(pages[adapter]!)
  await expect(button(page, 'Open A')).toBeVisible()
  if (adapter === 'svelte') await page.evaluate(() => customElements.whenDefined('ispa-dialog').then(() => undefined))
  for (const name of names) {
    await button(page, `Open ${name.toUpperCase()}`).click()
    await expect(dialog(page, name)).toBeVisible()
    await settle(page)
  }
}
const ORDERS: Name[][] = [['a', 'b', 'c'], ['a', 'c', 'b'], ['b', 'a', 'c'], ['b', 'c', 'a'], ['c', 'a', 'b'], ['c', 'b', 'a']]

for (const adapter of Object.keys(pages))
  test.describe(`${adapter}: three dialogs`, () => {
    test(`${adapter} B and then C close: the focus is on the button in A that opened B, then on the button of the page`, async ({ page }) => {
      await open(page, adapter, 'a', 'b', 'c')
      await run(page, ['shut', 'b'])
      expect(await focused(page)).toBe('in Dialog C')
      await run(page, ['shut', 'c'])
      expect(await focused(page)).toBe('Open B')
      await run(page, ['shut', 'a'])
      expect(await focused(page)).toBe('Open A')
    })

    for (const order of ORDERS) {
      test(`${adapter} closed one by one in the order ${order.join(', ')}: the focus stays in the dialog on top, and ends on the button of the page`, async ({ page }) => {
        await open(page, adapter, 'a', 'b', 'c')
        const left = new Set<Name>(['a', 'b', 'c'])
        for (const name of order) {
          await run(page, ['shut', name])
          left.delete(name)
          const top = [...left].at(-1)
          if (top) expect(await dialog(page, top).evaluate((el) => el.contains(document.activeElement)), `the focus is in ${top}`).toBe(true)
        }
        expect(await focused(page)).toBe('Open A')
      })

      test(`${adapter} closed at once in the order ${order.join(', ')}: the focus is on the button of the page`, async ({ page }) => {
        await open(page, adapter, 'a', 'b', 'c')
        await run(page, ['shut', ...order])
        expect(await focused(page)).toBe('Open A')
      })
    }
  })

const blur = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement).blur())
type How = 'disabled' | 'hidden' | 'removed'
/** The button is disabled, not shown any more, or taken off the page, without the component knowing. `undo` brings it back. */
async function take(page: Page, name: string, how: How, undo = false) {
  await page.evaluate(
    ([name, how, undo]) => {
      const el = [...document.querySelectorAll('button')].find((el) => el.textContent!.trim() === name)!
      if (how === 'disabled') el.disabled = !undo
      else if (how === 'hidden') el.style.display = undo ? '' : 'none'
      else el.remove()
    },
    [name, how, undo] as const,
  )
  await settle(page)
}

for (const adapter of Object.keys(pages)) {
  test.describe(`${adapter}: a dialog that has no opener of its own, or lost it`, () => {
    test(`${adapter} B opened by code with the focus nowhere; A closes, then B: the focus is on the button of the page`, async ({ page }) => {
      await open(page, adapter, 'a')
      await blur(page)
      await run(page, ['show', 'b'])
      await run(page, ['shut', 'a'])
      await run(page, ['shut', 'b'])
      expect(await focused(page)).toBe('Open A')
    })

    test(`${adapter} B opened by code with the focus nowhere; both close at once: the focus is on the button of the page`, async ({ page }) => {
      await open(page, adapter, 'a')
      await blur(page)
      await run(page, ['show', 'b'])
      await run(page, ['shut', 'a', 'b'])
      expect(await focused(page)).toBe('Open A')
    })

    test(`${adapter} B opened by code with the focus nowhere; B closes, then A: the focus is in A, then on the button of the page`, async ({ page }) => {
      await open(page, adapter, 'a')
      await blur(page)
      await run(page, ['show', 'b'])
      await run(page, ['shut', 'b'])
      expect(await focused(page)).toBe('in Dialog A')
      await run(page, ['shut', 'a'])
      expect(await focused(page)).toBe('Open A')
    })

    test(`${adapter} the button in A that opened B is gone; A closes, then B: the focus is on the button of the page`, async ({ page }) => {
      await open(page, adapter, 'a', 'b')
      await take(page, 'Open B', 'removed')
      await run(page, ['shut', 'a'])
      await run(page, ['shut', 'b'])
      expect(await focused(page)).toBe('Open A')
    })

    for (const start of ['in A', 'nowhere'])
      test(`${adapter} B opens and A closes in one task, with the focus ${start}; then B closes: the focus is on the button of the page`, async ({ page }) => {
        await open(page, adapter, 'a')
        if (start === 'nowhere') await blur(page)
        await run(page, ['show', 'b'], ['shut', 'a'])
        await run(page, ['shut', 'b'])
        expect(await focused(page)).toBe('Open A')
      })

    test(`${adapter} the button of the page is loading as A and B close: the focus waits beside it, not elsewhere on the page`, async ({ page }) => {
      await open(page, adapter, 'a', 'b')
      await take(page, 'Open A', 'disabled')
      await run(page, ['shut', 'a', 'b'])
      expect(await focused(page)).toBe('Area')
      await take(page, 'Open A', 'disabled', true)
      expect(await focused(page)).toBe('Open A')
    })

    test(`${adapter} the button of the page is hidden as A closes: the focus waits beside it, and is on it when it shows again`, async ({ page }) => {
      await open(page, adapter, 'a')
      await take(page, 'Open A', 'hidden')
      await run(page, ['shut', 'a'])
      expect(await focused(page)).toBe('Area')
      await take(page, 'Open A', 'hidden', true)
      expect(await focused(page)).toBe('Open A')
    })
  })

  // Plain HTML and Astro have no action bar that closes.
  if (adapter === 'html' || adapter === 'astro') continue
  test.describe(`${adapter}: an action bar whose button closes it`, () => {
    async function openBar(page: Page) {
      await open(page, adapter)
      await button(page, 'Open A').focus()
      await run(page, ['bar', true])
      await button(page, 'Discard').focus()
    }

    test(`${adapter} action bar: the focus goes back to where it came from`, async ({ page }) => {
      await openBar(page)
      await page.keyboard.press('Enter')
      await settle(page)
      expect(await focused(page)).toBe('Open A')
      expect(await page.locator('main [tabindex="-1"]:not(dialog *)').count()).toBe(0)
    })

    for (const how of ['disabled', 'hidden'] as const)
      test(`${adapter} action bar: that control is ${how}, so the focus waits beside it, and is on it when it is back`, async ({ page }) => {
        await openBar(page)
        await take(page, 'Open A', how)
        await page.keyboard.press('Enter')
        await settle(page)
        expect(await focused(page)).toBe('Area')
        await take(page, 'Open A', how, true)
        expect(await focused(page)).toBe('Open A')
      })

    test(`${adapter} action bar: that control is gone, so the focus is on the main part of the page`, async ({ page }) => {
      await openBar(page)
      await take(page, 'Open A', 'removed')
      await page.keyboard.press('Enter')
      await settle(page)
      expect(await focused(page)).toBe('main')
    })
  })
}

// The tests above open every dialog with the mouse, and a press with the mouse does not give a button the focus in every browser (WebKit does
// not, as Safari on macOS). Here the buttons are pressed with the keyboard, so in every browser they have the focus as the dialog opens.
async function openByKey(page: Page, adapter: string, ...names: Name[]) {
  await open(page, adapter)
  for (const name of names) {
    const opener = button(page, `Open ${name.toUpperCase()}`)
    await opener.focus()
    await expect(opener).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(dialog(page, name)).toBeVisible()
    await settle(page)
    expect(await focused(page)).toBe(`in Dialog ${name.toUpperCase()}`)
  }
}

for (const adapter of Object.keys(pages))
  test.describe(`${adapter}: dialogs opened with the keyboard`, () => {
    test(`${adapter} by keyboard: B closes under C, and the focus stays in C; then it is on the button in A, then on the button of the page`, async ({ page }) => {
      await openByKey(page, adapter, 'a', 'b', 'c')
      await run(page, ['shut', 'b'])
      expect(await focused(page)).toBe('in Dialog C')
      await run(page, ['shut', 'c'])
      expect(await focused(page)).toBe('Open B')
      await run(page, ['shut', 'a'])
      expect(await focused(page)).toBe('Open A')
    })

    for (const order of ORDERS) {
      // Where the focus is in between is the test above: this one is about its last place, whatever a browser did before.
      test(`${adapter} by keyboard, closed one by one in the order ${order.join(', ')}: the focus ends on the button of the page`, async ({ page }) => {
        await openByKey(page, adapter, 'a', 'b', 'c')
        for (const name of order) await run(page, ['shut', name])
        expect(await focused(page)).toBe('Open A')
      })

      test(`${adapter} by keyboard, closed at once in the order ${order.join(', ')}: the focus is on the button of the page`, async ({ page }) => {
        await openByKey(page, adapter, 'a', 'b', 'c')
        await run(page, ['shut', ...order])
        expect(await focused(page)).toBe('Open A')
      })
    }

    test(`${adapter} by keyboard: B opened by code with the focus nowhere; A closes, then B: the focus is on the button of the page`, async ({ page }) => {
      await openByKey(page, adapter, 'a')
      await blur(page)
      await run(page, ['show', 'b'])
      await run(page, ['shut', 'a'])
      await run(page, ['shut', 'b'])
      expect(await focused(page)).toBe('Open A')
    })

    for (const how of ['disabled', 'hidden'] as const)
      test(`${adapter} by keyboard: the button of the page is ${how} as A and B close, so the focus waits beside it, and is on it when it is back`, async ({ page }) => {
        await openByKey(page, adapter, 'a', 'b')
        await take(page, 'Open A', how)
        await run(page, ['shut', 'a', 'b'])
        expect(await focused(page)).toBe('Area')
        await take(page, 'Open A', how, true)
        expect(await focused(page)).toBe('Open A')
      })

    test(`${adapter} by keyboard: the button of the page is removed while A is open, so the focus is on what stood around it`, async ({ page }) => {
      await openByKey(page, adapter, 'a')
      await take(page, 'Open A', 'removed')
      await run(page, ['shut', 'a'])
      expect(await focused(page)).toBe('Area')
    })
  })
