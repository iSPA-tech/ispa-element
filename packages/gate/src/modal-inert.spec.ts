import { expect, test, type Page } from '@playwright/test'
import type { Name, StackWindow } from '../../../apps/docs/src/behaviour/dialog-stack.ts'

// The dialogs that lie under the one on top have the `inert` attribute, and get back what they had before. A browser already treats them so,
// but WebKit forgets it for a dialog that was on top before: Tab walked into it, Enter pressed its OK, and a dialog closed under the top one took the
// focus down with it. The second half is where the focus goes when the dialog was opened with the mouse. It runs with `gate:stacked-modal`, on the pages of dialog-stack.spec.ts and
// stacked-modal.spec.ts.

const pages: Record<string, string> = {
  vue: '/behaviour.html?page=vue-dialog-stack',
  react: '/behaviour.html?page=react-dialog-stack',
  svelte: '/behaviour.html?page=svelte-dialog-stack',
  html: '/behaviour.html?page=html-dialog-stack',
  blade: '/blade/behaviour/dialog-stack.html?page=blade',
  astro: '/astro-behaviour/dialog-stack.html?page=astro',
}
const stacked = (adapter: string) => pages[adapter]!.replace('dialog-stack', 'stacked-modal')
const NAMES: Name[] = ['a', 'b', 'c']
const ORDERS: Name[][] = [['a', 'b', 'c'], ['a', 'c', 'b'], ['b', 'a', 'c'], ['b', 'c', 'a'], ['c', 'a', 'b'], ['c', 'b', 'a']]

const pageErrors = new WeakMap<Page, string[]>()
test.beforeEach(({ page }) => {
  const errors: string[] = []
  pageErrors.set(page, errors)
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    // Firefox warns about the picker of plain HTML when its field has no list. It has nothing to do with dialogs, and the pages of the other specs have no such picker.
    if (message.text().includes('Empty string passed to getElementById()')) return
    if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text())
  })
})
test.afterEach(({ page }) => expect(pageErrors.get(page)).toEqual([]))

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const dialog = (page: Page, name: Name) => page.getByRole('dialog', { name: `Dialog ${name.toUpperCase()}`, exact: true })
/** Everything that was on its way (a render, the `close` event, a frame) has arrived. */
const settle = (page: Page) => page.waitForTimeout(150)
async function run(page: Page, ...calls: [keyof StackWindow, ...(Name | boolean)[]][]) {
  await page.evaluate((calls) => {
    const tools = window as unknown as Record<string, (...args: unknown[]) => void>
    for (const [name, ...args] of calls) tools[name]!(...args)
  }, calls)
  await settle(page)
}
const focused = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement
    if (!el || el === document.body) return 'nothing'
    if (el.matches('button')) return el.textContent!.trim()
    const dialog = el.closest('dialog')
    if (dialog) return `in ${dialog.querySelector('h2')!.textContent!.trim()}`
    return el.closest('section')?.getAttribute('aria-label') ?? el.localName
  })
/** The open dialogs, in the order of their names: `a inert, b`. A dialog that has closed and is inert is named too. */
const stack = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('dialog')]
      .filter((el) => el.open || el.hasAttribute('inert'))
      .map((el) => `${el.querySelector('h2')!.textContent!.trim().slice(-1).toLowerCase()}${el.open ? '' : ' closed'}${el.hasAttribute('inert') ? ' inert' : ''}`)
      .sort()
      .join(', '),
  )

async function goto(page: Page, adapter: string, url = pages[adapter]!) {
  await page.goto(url)
  await expect(button(page, 'Open A')).toBeVisible()
  if (adapter === 'svelte') await page.evaluate(() => customElements.whenDefined('ispa-dialog').then(() => undefined))
}
async function open(page: Page, adapter: string, by: 'mouse' | 'keyboard', ...names: Name[]) {
  await goto(page, adapter)
  for (const name of names) {
    const opener = button(page, `Open ${name.toUpperCase()}`)
    if (by === 'mouse') await opener.click()
    else {
      await opener.focus()
      await page.keyboard.press('Enter')
    }
    await expect(dialog(page, name)).toBeVisible()
    await settle(page)
  }
}
/** What a screen reader is given, as Chromium builds it. Playwright has no such view of the other browsers, and its own roles do not know `inert`. */
async function exposed(page: Page): Promise<string[]> {
  const client = await page.context().newCDPSession(page)
  const { nodes } = (await client.send('Accessibility.getFullAXTree')) as { nodes: { ignored: boolean; role?: { value: string }; name?: { value: string } }[] }
  await client.detach()
  return nodes.filter((node) => !node.ignored && ['button', 'dialog'].includes(node.role?.value ?? '')).map((node) => `${node.role!.value} ${node.name?.value ?? ''}`)
}
/** The select of this dialog shows "Blue". A field with a search holds the text as its value. */
const chosen = (page: Page, name: Name) =>
  dialog(page, name).evaluate((el: HTMLElement) => el.innerText.includes('Blue') || [...el.querySelectorAll('input')].some((input) => input.value === 'Blue'))
/** Whether a script can put the focus on this button. */
const takesFocus = (page: Page, name: string) =>
  page.evaluate((name) => {
    const before = document.activeElement as HTMLElement
    const el = [...document.querySelectorAll('button')].find((el) => el.textContent!.trim() === name)!
    el.focus()
    const took = document.activeElement === el
    before.focus()
    return took
  }, name)

for (const adapter of Object.keys(pages)) {
  test.describe(`${adapter}: the dialogs under the one on top`, () => {
    test(`${adapter} one dialog: nothing is inert, and nothing is left`, async ({ page }) => {
      await open(page, adapter, 'keyboard', 'a')
      expect(await stack(page)).toBe('a')
      await page.keyboard.press('Escape')
      await settle(page)
      expect(await stack(page)).toBe('')
      expect(await focused(page)).toBe('Open A')
    })

    test(`${adapter} Escape closes one dialog at a time, and the next one can be used again`, async ({ page }) => {
      await open(page, adapter, 'keyboard', 'a', 'b')
      expect(await stack(page)).toBe('a inert, b')
      await button(page, 'Open C').focus()
      await page.keyboard.press('Enter')
      await expect(dialog(page, 'c')).toBeVisible()
      await settle(page)
      expect(await stack(page)).toBe('a inert, b inert, c')
      expect(await takesFocus(page, 'Open B')).toBe(false)
      expect(await takesFocus(page, 'Open C')).toBe(false)
      for (const [left, at] of [['a inert, b', 'Open C'], ['a', 'Open B'], ['', 'Open A']] as const) {
        await page.keyboard.press('Escape')
        await settle(page)
        expect(await stack(page)).toBe(left)
        expect(await focused(page)).toBe(at)
      }
    })

    for (const key of ['Tab', 'Shift+Tab'])
      test(`${adapter} ${key} and then Enter never reach a dialog under the top one`, async ({ page }) => {
        await open(page, adapter, 'keyboard', 'a', 'b', 'c')
        for (let i = 0; i < 10; i++) {
          await page.keyboard.press(key)
          expect(await focused(page)).toMatch(/^(nothing|in Dialog C|OK|Cancel|)$/)
          expect(await page.evaluate(() => document.activeElement?.closest('dialog')?.querySelector('h2')?.textContent?.trim() ?? 'Dialog C')).toBe('Dialog C')
        }
        await page.keyboard.press('Enter')
        await settle(page)
        // Enter may have answered C, and never A or B.
        expect(await stack(page)).toMatch(/^a inert, b( inert, c)?$/)
      })

    test(`${adapter} a screen reader is given the top dialog and its controls only, and the one under it again when it closes`, async ({ page, browserName }) => {
      await open(page, adapter, 'keyboard', 'a', 'b')
      const check = async (there: string[], hidden: string[]) => {
        if (browserName !== 'chromium') return
        const list = await exposed(page)
        for (const name of there) expect(list).toContain(name)
        for (const name of hidden) expect(list).not.toContain(name)
      }
      await check(['dialog Dialog B', 'button Open C', 'button Panel'], ['dialog Dialog A', 'button Open B', 'button Open A'])
      expect(await takesFocus(page, 'Open C')).toBe(true)
      expect(await takesFocus(page, 'Open B')).toBe(false)
      await run(page, ['shut', 'b'])
      await check(['dialog Dialog A', 'button Open B'], ['dialog Dialog B', 'button Open C', 'button Open A'])
      expect(await takesFocus(page, 'Open B')).toBe(true)
      await run(page, ['shut', 'a'])
      await check(['button Open A'], ['dialog Dialog A', 'button Open B'])
    })

    for (const order of ORDERS) {
      test(`${adapter} closed in the order ${order.join(', ')}: only the top one can be used, and nothing is left inert`, async ({ page }) => {
        await open(page, adapter, 'mouse', 'a', 'b', 'c')
        const left = [...NAMES]
        for (const name of order) {
          await run(page, ['shut', name])
          left.splice(left.indexOf(name), 1)
          expect(await stack(page)).toBe(left.map((name, i) => (i < left.length - 1 ? `${name} inert` : name)).join(', '))
          if (left.length) expect(await page.evaluate(() => document.activeElement!.closest('dialog')?.querySelector('h2')!.textContent!.trim())).toBe(`Dialog ${left.at(-1)!.toUpperCase()}`)
        }
        expect(await focused(page)).toBe('Open A')
      })

      test(`${adapter} taken off the page in the order ${order.join(', ')}: the same`, async ({ page }) => {
        await open(page, adapter, 'mouse', 'a', 'b', 'c')
        const left = [...NAMES]
        for (const name of order) {
          await run(page, ['drop', name])
          left.splice(left.indexOf(name), 1)
          expect(await stack(page)).toBe(left.map((name, i) => (i < left.length - 1 ? `${name} inert` : name)).join(', '))
          if (left.length) expect(await page.evaluate(() => document.activeElement!.closest('dialog')?.querySelector('h2')!.textContent!.trim())).toBe(`Dialog ${left.at(-1)!.toUpperCase()}`)
        }
        expect(await focused(page)).toBe('Open A')
      })
    }

    test(`${adapter} a script takes the top dialog out behind the back of the component: the one under it can be used`, async ({ page }) => {
      await open(page, adapter, 'mouse', 'a', 'b')
      await dialog(page, 'b').evaluate((el) => el.remove())
      await settle(page)
      expect(await stack(page)).toBe('a')
      await dialog(page, 'a').getByRole('textbox', { name: 'Name' }).fill('Ann')
      expect(await focused(page)).toBe('in Dialog A')
    })

    test(`${adapter} closed and opened again, also over the one that lay on it`, async ({ page }) => {
      await open(page, adapter, 'mouse', 'a', 'b')
      for (let i = 0; i < 3; i++) {
        await run(page, ['shut', 'b'])
        expect(await stack(page)).toBe('a')
        await button(page, 'Open B').click()
        await settle(page)
        expect(await stack(page)).toBe('a inert, b')
      }
      await run(page, ['shut', 'a'])
      expect(await stack(page)).toBe('b')
      await run(page, ['show', 'a'])
      expect(await stack(page)).toBe('a, b inert')
      expect(await focused(page)).toBe('in Dialog A')
      await page.keyboard.press('Escape')
      await settle(page)
      expect(await stack(page)).toBe('b')
      await page.keyboard.press('Escape')
      await settle(page)
      expect(await stack(page)).toBe('')
      expect(await focused(page)).toBe('Open A')
    })

    for (const names of [['b', 'c'], ['c', 'b']] as Name[][])
      test(`${adapter} ${names.join(' and ')} opened in one task: the one that is seen on top is the one that can be used`, async ({ page }) => {
        await open(page, adapter, 'keyboard', 'a')
        await run(page, ['show', ...names])
        const top = await page.evaluate(() => {
          const over = (el: Element) => {
            const box = el.querySelector('h2')!.getBoundingClientRect()
            return el.contains(document.elementFromPoint(box.x + 2, box.y + box.height / 2))
          }
          return [...document.querySelectorAll('dialog[open]')].filter(over).map((el) => el.querySelector('h2')!.textContent!.trim().slice(-1).toLowerCase())
        })
        expect(top).toHaveLength(1)
        expect(await stack(page)).toBe(NAMES.map((name) => (name === top[0] ? name : `${name} inert`)).join(', '))
        await dialog(page, top[0] as Name).getByRole('textbox', { name: 'Name' }).fill('Ann')
        await page.keyboard.press('Escape')
        await settle(page)
        expect((await stack(page)).split(', ').filter((name) => !name.endsWith('inert'))).toHaveLength(1)
        await run(page, ['shut', 'a'], ['shut', 'b'], ['shut', 'c'])
        expect(await stack(page)).toBe('')
      })

    test(`${adapter} a dialog that was inert before keeps its attribute as it was`, async ({ page }) => {
      await goto(page, adapter)
      await run(page, ['show', 'a'])
      await dialog(page, 'a').evaluate((el) => el.setAttribute('inert', 'inert'))
      await run(page, ['show', 'b'])
      await run(page, ['show', 'c'])
      expect(await stack(page)).toBe('a inert, b inert, c')
      await run(page, ['shut', 'c'])
      await run(page, ['shut', 'b'])
      expect(await stack(page)).toBe('a inert')
      expect(await page.locator('dialog[inert]').getAttribute('inert')).toBe('inert')
      await run(page, ['shut', 'a'])
      expect(await stack(page)).toBe('a closed inert')
    })

    test(`${adapter} a dialog that was inert before it opened stays so, under another one and after it`, async ({ page }) => {
      await open(page, adapter, 'mouse', 'a')
      await page.evaluate(() => [...document.querySelectorAll('dialog')].find((el) => el.querySelector('h2')?.textContent!.trim() === 'Dialog B')?.setAttribute('inert', ''))
      // Vue and React draw the dialog at its first open: there it is open by then.
      await run(page, ['show', 'b'])
      await page.evaluate(() => [...document.querySelectorAll('dialog')].find((el) => el.querySelector('h2')?.textContent!.trim() === 'Dialog B')!.setAttribute('inert', ''))
      await run(page, ['show', 'c'])
      expect(await stack(page)).toBe('a inert, b inert, c')
      await run(page, ['shut', 'c'])
      expect(await stack(page)).toBe('a inert, b inert')
      await run(page, ['shut', 'b'])
      expect(await stack(page)).toBe('a, b closed inert')
    })

    test(`${adapter} B closes as C opens, in one task: the focus stays in the dialog that has just opened`, async ({ page }) => {
      await open(page, adapter, 'mouse', 'a', 'b')
      await run(page, ['show', 'c'], ['shut', 'b'])
      expect(await stack(page)).toBe('a inert, c')
      expect(await focused(page)).toBe('in Dialog C')
      await run(page, ['show', 'b'])
      await run(page, ['shut', 'b'], ['shut', 'c'], ['show', 'b'])
      expect(await stack(page)).toBe('a inert, b')
      expect(await focused(page)).toBe('in Dialog B')
      await run(page, ['shut', 'b'])
      await run(page, ['shut', 'a'])
      expect(await focused(page)).toBe('Open A')
    })
  })

  test.describe(`${adapter}: panels of a dialog that lies over another`, () => {
    for (const by of ['mouse', 'keyboard'] as const) {
      test(`${adapter} popover by ${by}: its button can be used, and Escape closes it before the dialog`, async ({ page }) => {
        await open(page, adapter, by, 'a', 'b')
        await button(page, 'Panel').focus()
        if (by === 'mouse') await button(page, 'Panel').click()
        else await page.keyboard.press('Enter')
        const inside = button(page, 'In the panel')
        await expect(inside).toBeVisible()
        await inside.evaluate((el) => el.addEventListener('click', () => (el.dataset.pressed = '')))
        if (by === 'mouse') await inside.click()
        else {
          await inside.focus()
          await expect(inside).toBeFocused()
          await page.keyboard.press('Enter')
        }
        await expect(inside).toHaveAttribute('data-pressed', '')
        await page.keyboard.press('Escape')
        await expect(inside).toBeHidden()
        expect(await stack(page)).toBe('a inert, b')
        await page.keyboard.press('Escape')
        await settle(page)
        expect(await stack(page)).toBe('a')
      })

      test(`${adapter} select by ${by}: an option can be chosen`, async ({ page }) => {
        await open(page, adapter, by, 'a', 'b')
        const box = page.getByRole('combobox', { name: 'Colour' })
        const option = page.getByRole('option', { name: 'Blue' })
        if (by === 'mouse') await box.click()
        else {
          await box.focus()
          await page.keyboard.press('ArrowDown')
        }
        await expect(option).toBeVisible()
        if (by === 'mouse') await option.click()
        else {
          await page.keyboard.press('End')
          await page.keyboard.press('Enter')
        }
        await expect(option).toBeHidden()
        await expect.poll(() => chosen(page, 'b')).toBe(true)
        expect(await stack(page)).toBe('a inert, b')
      })

      test(`${adapter} date and time picker by ${by}: a value can be chosen`, async ({ page }) => {
        await open(page, adapter, by, 'a', 'b')
        const day = page.getByRole('combobox', { name: 'Day' })
        await expect(day).toHaveValue('')
        const today = page.locator('[role="gridcell"]:not([aria-disabled="true"])').nth(10)
        if (by === 'mouse') {
          await day.click()
          await today.click()
        } else {
          await day.focus()
          await page.keyboard.press('ArrowDown')
          await expect(today).toBeVisible()
          await settle(page)
          expect(await page.evaluate(() => document.activeElement!.closest('dialog') !== null)).toBe(true)
          await page.keyboard.press('ArrowRight')
          await page.keyboard.press('Enter')
        }
        await expect(day).toHaveValue(/\d{4}/)
        const hour = page.getByRole('combobox', { name: 'Hour' })
        const nine = page.locator('[data-column="hour"] [data-value="9"]')
        if (by === 'mouse') await hour.click()
        else {
          await hour.focus()
          await page.keyboard.press('ArrowDown')
        }
        await expect(nine).toBeVisible()
        await nine.click()
        await page.locator('dialog [role="dialog"]').filter({ has: nine }).getByRole('button', { name: 'OK', exact: true }).click()
        await expect(hour).toHaveValue(/09/)
        expect(await stack(page)).toBe('a inert, b')
      })
    }
  })

  test(`${adapter} an OK that waits: the modal under it stays inert until the answer`, async ({ page }) => {
    await goto(page, adapter, stacked(adapter))
    const modal = (name: string) => page.getByRole('dialog', { name: `Modal ${name}`, exact: true })
    await button(page, 'Open A').click()
    await modal('A').getByRole('button', { name: 'Open B' }).click()
    await modal('B').getByRole('button', { name: 'OK', exact: true }).click()
    await settle(page)
    expect(await stack(page)).toBe('a inert, b')
    await page.evaluate(() => (window as unknown as { answerOk: () => void }).answerOk())
    await expect(modal('B')).toBeHidden()
    await settle(page)
    expect(await stack(page)).toBe('a')
    await expect(modal('A').getByRole('button', { name: 'Open B' })).toBeFocused()
  })

  test.describe(`${adapter}: opened with the mouse`, () => {
    test(`${adapter} the focus goes back to the button that was pressed, without a ring after a press`, async ({ page }) => {
      await open(page, adapter, 'mouse', 'a')
      await dialog(page, 'a').getByRole('heading').click()
      await run(page, ['shut', 'a'])
      expect(await focused(page)).toBe('Open A')
      expect(await button(page, 'Open A').evaluate((el) => el.matches(':focus-visible'))).toBe(false)
    })

    test(`${adapter} a click that a script sends counts as a press: nothing had the focus then in any browser`, async ({ page }) => {
      await goto(page, adapter)
      await button(page, 'Open A').evaluate((el) => (el as HTMLElement).click())
      await settle(page)
      await page.keyboard.press('Escape')
      await settle(page)
      expect(await focused(page)).toBe('Open A')
    })

    test(`${adapter} the control that had the focus keeps its right when a script opens the dialog`, async ({ page }) => {
      await goto(page, adapter)
      await page.evaluate(() => document.querySelector('section')!.insertAdjacentHTML('beforeend', '<button type="button">Other</button>'))
      await button(page, 'Open A').click()
      await settle(page)
      await page.keyboard.press('Escape')
      await settle(page)
      await button(page, 'Other').focus()
      await run(page, ['show', 'a'])
      await run(page, ['shut', 'a'])
      expect(await focused(page)).toBe('Other')
    })

    test(`${adapter} a press beside every control forgets the last one`, async ({ page }) => {
      await open(page, adapter, 'mouse', 'a')
      await page.keyboard.press('Escape')
      await settle(page)
      await page.mouse.click(600, 600)
      await run(page, ['show', 'a'])
      await run(page, ['shut', 'a'])
      expect(await focused(page)).toBe('nothing')
    })

    test(`${adapter} the button in A is disabled as B closes: the focus is in A, and not on the page or nowhere`, async ({ page }) => {
      await open(page, adapter, 'mouse', 'a', 'b')
      await page.evaluate(() => ([...document.querySelectorAll('button')].find((el) => el.textContent!.trim() === 'Open B')!.disabled = true))
      await run(page, ['shut', 'b'])
      expect(await focused(page)).toBe('in Dialog A')
      await run(page, ['shut', 'a'])
      expect(await focused(page)).toBe('Open A')
    })
  })

  // Vue and React draw their dialogs in the body. The others leave them where the page wrote them, which may be inside another one.
  if (adapter !== 'vue' && adapter !== 'react')
    test(`${adapter} a dialog in the markup of the one under it can be used`, async ({ page, browserName }) => {
      await goto(page, adapter)
      await page.evaluate(() => {
        const find = (name: string) => [...document.querySelectorAll('dialog')].find((el) => el.querySelector('h2')!.textContent!.trim() === name)!
        const [a, b] = [find('Dialog A'), find('Dialog B')]
        a.querySelector('input')!.after(b.closest('ispa-dialog') ?? b)
      })
      await settle(page)
      await button(page, 'Open A').click()
      await settle(page)
      await button(page, 'Open B').click()
      await expect(dialog(page, 'b')).toBeVisible()
      await settle(page)
      expect(await focused(page)).toBe('in Dialog B')
      await page.keyboard.type('Ann')
      await expect(dialog(page, 'b').getByRole('textbox', { name: 'Name' })).toHaveValue('Ann')
      if (browserName === 'chromium') {
        const list = await exposed(page)
        expect(list).toContain('dialog Dialog B')
        expect(list).toContain('button Open C')
        expect(list).not.toContain('button Open B')
      }
      expect(await takesFocus(page, 'Open B')).toBe(false)
      // The mouse itself: `click()` of Playwright waits for ever here. It takes everything inside an inert element for inert, and does not know that
      // a dialog in the top layer is not.
      for (const target of [page.getByRole('combobox', { name: 'Colour' }), page.getByRole('option', { name: 'Blue' }), button(page, 'Open C')]) {
        await expect(target).toBeVisible()
        await settle(page)
        const box = (await target.boundingBox())!
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
      }
      await expect(dialog(page, 'c')).toBeVisible()
      expect(await chosen(page, 'b')).toBe(true)
      for (const at of ['Open C', 'Open B', 'Open A']) {
        await page.keyboard.press('Escape')
        await settle(page)
        expect(await focused(page)).toBe(at)
      }
      expect(await stack(page)).toBe('')
    })

  // Plain HTML and Astro: the page calls the dialog itself, and may go on in the same task.
  if (adapter === 'html' || adapter === 'astro') {
    test(`${adapter} the page closes A and puts the focus on the part around the button that opened it: it stays there`, async ({ page }) => {
      await open(page, adapter, 'mouse', 'a')
      await page.evaluate(() => {
        document.querySelector<HTMLDialogElement>('#a')!.close()
        const area = document.querySelector('section')!
        area.tabIndex = -1
        area.focus()
      })
      await settle(page)
      expect(await focused(page)).toBe('Area')
    })

    test(`${adapter} the page closes B and puts the focus on a field of A in the same task: it stays there`, async ({ page }) => {
      await open(page, adapter, 'mouse', 'a', 'b')
      await page.evaluate(() => {
        document.querySelector<HTMLDialogElement>('#b')!.close()
        document.querySelector<HTMLElement>('#a input')!.focus()
      })
      await settle(page)
      expect(await page.evaluate(() => document.activeElement === document.querySelector('#a input'))).toBe(true)
    })
  }
}
