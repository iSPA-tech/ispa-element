import { expect, test, type Locator, type Page } from '@playwright/test'
import type { StackedWindow } from '../../../apps/docs/src/behaviour/stacked-modal.ts'

// A modal over a modal, in every adapter with one: where the focus is, which one closes, and what is left on the page afterwards.
// Only a real browser has the top layer, the inert page and the focus that a <dialog> gives back. The pages are
// apps/docs/src/behaviour/stacked-modal* and packages/astro/test/behaviour/src/pages/stacked-modal.astro.
// `order` is which modal comes first: in the markup of a framework, or in the calls of a page without one. Modal A is the lower one.

const pages: Record<string, string> = {
  vue: '/behaviour.html?page=vue-stacked-modal',
  react: '/behaviour.html?page=react-stacked-modal',
  svelte: '/behaviour.html?page=svelte-stacked-modal',
  html: '/behaviour.html?page=html-stacked-modal',
  blade: '/blade/behaviour/stacked-modal.html?page=blade',
  astro: '/astro-behaviour/stacked-modal.html?page=astro',
}
/** Plain HTML and Astro have no OK that waits (modal.md): there the page waits, and no button is busy. */
const waits = (adapter: string) => adapter !== 'html' && adapter !== 'astro'

// No page of this spec may raise an error of its own, or write one to the console (a state set after the component is gone).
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

const outside = (page: Page, name: string) => page.locator('main').getByRole('button', { name, exact: true })
const modal = (page: Page, name: 'A' | 'B') => page.getByRole('dialog', { name: `Modal ${name}`, exact: true })
const inside = (page: Page, name: 'A' | 'B', button: string) => modal(page, name).getByRole('button', { name: button, exact: true })
const run = (page: Page, name: keyof StackedWindow, ...args: boolean[]) =>
  page.evaluate(([name, args]) => (window as unknown as Record<string, (...args: boolean[]) => void>)[name as string]!(...(args as boolean[])), [name, args] as const)
/** Everything that was on its way (a render, the `close` event, a promise) has arrived. */
const settle = (page: Page) => page.waitForTimeout(150)
const locked = (page: Page) => page.evaluate(() => getComputedStyle(document.body).overflow === 'hidden')

async function openA(page: Page) {
  // Longer than the window, so that the lock has something to hold.
  await page.addStyleTag({ content: 'main { min-height: 3000px }' })
  await outside(page, 'Open A').click()
  await expect(modal(page, 'A')).toBeVisible()
}
async function openB(page: Page) {
  await inside(page, 'A', 'Open B').click()
  await expect(modal(page, 'B')).toBeVisible()
}

/** Nothing of a dialog is left: the page scrolls, no backdrop or `inert` holds it, and its buttons answer a real press. */
async function expectPageFree(page: Page) {
  await settle(page)
  expect(await page.locator('dialog:modal, dialog[open]').count()).toBe(0)
  expect(await locked(page), 'the page is still locked').toBe(false)
  expect(await page.evaluate(() => document.body.style.cssText)).toBe('')
  expect(await page.evaluate(() => [...document.querySelectorAll('body, body > *, main, main > *')].filter((el) => el.matches('[inert], [aria-hidden="true"]')).length)).toBe(0)
  const before = Number(await page.getByTestId('presses').textContent())
  await outside(page, 'Count').click()
  await expect(page.getByTestId('presses')).toHaveText(String(before + 1))
}

for (const [adapter, url] of Object.entries(pages))
  for (const order of ['ab', 'ba'] as const)
    test.describe(`${adapter} ${order}`, () => {
      const name = `${adapter} ${order}:`
      test.beforeEach(async ({ page }) => {
        await page.goto(`${url}&order=${order}`)
        await expect(outside(page, 'Open A')).toBeVisible()
        if (adapter === 'svelte') await page.evaluate(() => customElements.whenDefined('ispa-dialog').then(() => undefined))
        await openA(page)
      })

      test(`${name} closing B gives the focus back to its button in A, and closing A to the button of the page`, async ({ page }) => {
        expect(await locked(page)).toBe(true)
        await openB(page)
        expect(await modal(page, 'B').evaluate((el) => el.contains(document.activeElement))).toBe(true)
        await inside(page, 'B', 'Cancel').click()
        await expect(modal(page, 'B')).toBeHidden()
        await expect(modal(page, 'A')).toBeVisible()
        await expect(inside(page, 'A', 'Open B')).toBeFocused()
        await settle(page)
        expect(await locked(page), 'A is open still').toBe(true)
        await inside(page, 'A', 'Cancel').click()
        await expect(modal(page, 'A')).toBeHidden()
        await expect(outside(page, 'Open A')).toBeFocused()
        await expectPageFree(page)
      })

      test(`${name} Escape closes only the modal on top`, async ({ page }) => {
        await openB(page)
        await page.keyboard.press('Escape')
        await expect(modal(page, 'B')).toBeHidden()
        await settle(page)
        await expect(modal(page, 'A')).toBeVisible()
        await expect(inside(page, 'A', 'Open B')).toBeFocused()
        await page.keyboard.press('Escape')
        await expect(modal(page, 'A')).toBeHidden()
        await expect(outside(page, 'Open A')).toBeFocused()
        await expectPageFree(page)
      })

      for (const key of ['Tab', 'Shift+Tab'])
        test(`${name} ${key} never leaves the modal on top for A or the page`, async ({ page }) => {
          await openB(page)
          const seen = new Set<string>()
          for (let i = 0; i < 12; i++) {
            await page.keyboard.press(key)
            // At the end of the controls the browser itself may take the focus: the page then has it on the body or the dialog.
            const at = await page.evaluate(() => {
              const el = document.activeElement!
              if (el === document.body) return 'nothing'
              return el.closest('dialog')?.getAttribute('aria-labelledby') === [...document.querySelectorAll('h2')].find((title) => title.textContent!.trim() === 'Modal B')!.id ? `B ${el.tagName} ${el.textContent!.trim()}` : `outside: ${el.outerHTML}`
            })
            seen.add(at)
          }
          expect([...seen].filter((at) => at.startsWith('outside'))).toEqual([])
          // It does move: the field, Cancel, OK and the corner button.
          expect([...seen].filter((at) => at.startsWith('B')).length).toBeGreaterThanOrEqual(4)
        })

      test(`${name} both closed in one update give the focus back to the button of the page`, async ({ page }) => {
        await openB(page)
        await run(page, 'closeBoth')
        await expect(modal(page, 'A')).toBeHidden()
        await expect(modal(page, 'B')).toBeHidden()
        await settle(page)
        await expect(outside(page, 'Open A')).toBeFocused()
        await expectPageFree(page)
      })

      test(`${name} A closed under B leaves B alone, and B then gives the focus back to the button of the page`, async ({ page }) => {
        await openB(page)
        await run(page, 'setA', false)
        await expect(modal(page, 'A')).toBeHidden()
        await settle(page)
        await expect(modal(page, 'B')).toBeVisible()
        expect(await locked(page), 'B is open still').toBe(true)
        expect(await modal(page, 'B').evaluate((el) => el.contains(document.activeElement)), 'the focus stays in B').toBe(true)
        await inside(page, 'B', 'Cancel').click()
        await expect(modal(page, 'B')).toBeHidden()
        await settle(page)
        await expect(outside(page, 'Open A')).toBeFocused()
        await expectPageFree(page)
      })

      test(`${name} a late OK of B closes B only, after a rejection that closes nothing`, async ({ page }) => {
        await openB(page)
        const ok = inside(page, 'B', 'OK')
        await ok.click()
        await expect(page.locator('output')).toHaveText('1')
        if (waits(adapter)) await expect(ok).toHaveAttribute('aria-busy', 'true')
        await run(page, 'rejectOk')
        await settle(page)
        await expect(ok).not.toHaveAttribute('aria-busy', 'true')
        await expect(modal(page, 'B')).toBeVisible()
        await expect(modal(page, 'A')).toBeVisible()
        await ok.click()
        await expect(page.locator('output')).toHaveText('2')
        await run(page, 'answerOk')
        await expect(modal(page, 'B')).toBeHidden()
        await settle(page)
        await expect(modal(page, 'A')).toBeVisible()
        await expect(inside(page, 'A', 'Open B')).toBeFocused()
        await inside(page, 'A', 'Cancel').click()
        await expectPageFree(page)
      })

      for (const [late, how] of [['fulfils', 'answerOk'], ['rejects', 'rejectOk']] as const) {
        test(`${name} an OK that ${late} after B was closed does not close or change A`, async ({ page }) => {
          await openB(page)
          await inside(page, 'B', 'OK').click()
          await expect(page.locator('output')).toHaveText('1')
          await run(page, 'setB', false)
          await expect(modal(page, 'B')).toBeHidden()
          const field = modal(page, 'A').getByRole('textbox', { name: 'Name' })
          await field.fill('Ann')
          await run(page, how)
          await settle(page)
          await expect(modal(page, 'A')).toBeVisible()
          await expect(modal(page, 'B')).toBeHidden()
          await expect(field).toHaveValue('Ann')
          await expect(field).toBeFocused()
          await expect(inside(page, 'A', 'OK')).not.toHaveAttribute('aria-busy', 'true')
          await inside(page, 'A', 'OK').click()
          await expect(modal(page, 'A')).toBeHidden()
          await expect(outside(page, 'Open A')).toBeFocused()
          await expectPageFree(page)
        })

        test(`${name} B opened again while its first OK waits is not busy, and stays open when that OK ${late}`, async ({ page }) => {
          await openB(page)
          await inside(page, 'B', 'OK').click()
          await expect(page.locator('output')).toHaveText('1')
          await run(page, 'setB', false)
          await expect(modal(page, 'B')).toBeHidden()
          await openB(page)
          await expect(inside(page, 'B', 'OK')).not.toHaveAttribute('aria-busy', 'true')
          await expect(inside(page, 'B', 'Cancel')).toBeEnabled()
          await run(page, how)
          await settle(page)
          await expect(modal(page, 'B')).toBeVisible()
          await expect(modal(page, 'A')).toBeVisible()
          await inside(page, 'B', 'Cancel').click()
          await expect(inside(page, 'A', 'Open B')).toBeFocused()
          await inside(page, 'A', 'Cancel').click()
          await expectPageFree(page)
        })
      }

      test(`${name} both closed and opened again at once work as the first time, and leave nothing behind`, async ({ page }) => {
        await openB(page)
        for (let i = 0; i < 3; i++) {
          await run(page, 'closeBoth')
          await run(page, 'setA', true)
          await run(page, 'setB', true)
        }
        await settle(page)
        await expect(modal(page, 'A')).toBeVisible()
        await expect(modal(page, 'B')).toBeVisible()
        expect(await locked(page)).toBe(true)
        await page.keyboard.press('Escape')
        await expect(modal(page, 'B')).toBeHidden()
        await settle(page)
        await expect(modal(page, 'A')).toBeVisible()
        await page.keyboard.press('Escape')
        await expect(modal(page, 'A')).toBeHidden()
        await expectPageFree(page)
      })

      for (const [late, how] of [['fulfils', 'answerOk'], ['rejects', 'rejectOk']] as const)
        test(`${name} both leave the page while the OK of B waits, and it ${late} later: no error, and the page is free`, async ({ page }) => {
          await openB(page)
          await inside(page, 'B', 'OK').click()
          await expect(page.locator('output')).toHaveText('1')
          await run(page, 'unmount')
          await expect(page.getByRole('dialog')).toHaveCount(0)
          await settle(page)
          await expect(outside(page, 'Open A')).toBeFocused()
          await run(page, how)
          await expectPageFree(page)
        })

      // The question that stands over a form in an admin: its OK closes both.
      if (adapter === 'vue' || adapter === 'blade')
        test(`${name} a confirm over A whose OK closes A too gives the focus back to the button of the page`, async ({ page }) => {
          await inside(page, 'A', 'Discard').click()
          const question = page.locator('dialog:modal', { hasText: 'Discard?' })
          await expect(question).toBeVisible()
          await question.getByRole('button', { name: 'OK', exact: true }).click()
          await expect(modal(page, 'A')).toBeHidden()
          await settle(page)
          await expect(outside(page, 'Open A')).toBeFocused()
          await expectPageFree(page)
        })
    })

// The tests above press every button with the mouse, and a press with the mouse does not give a button the focus in every browser (WebKit does
// not, as Safari on macOS). Then nothing had the focus as the dialog opened, and there is nothing to give back to. The tests below say how the
// button got the focus, or ask only for what modal.md promises: "the focus returns to the element that had it before".

/** Press a button as a person at the keyboard does. */
async function pressKey(page: Page, target: Locator, key: 'Enter' | 'Space' = 'Enter') {
  await target.focus()
  await expect(target).toBeFocused()
  await page.keyboard.press(key)
}
/** Where the focus is in the stack: `B OK`, `A <dialog>`, `page Count` or `nothing`. */
const place = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement
    if (!el || el === document.body) return 'nothing'
    const dialog = el.closest('dialog')
    const name = el === dialog ? '<dialog>' : (el.getAttribute('aria-label') ?? el.textContent!.trim())
    return `${dialog ? dialog.querySelector('h2')!.textContent!.trim().replace('Modal ', '') : 'page'} ${name}`
  })

for (const [adapter, url] of Object.entries(pages))
  for (const order of ['ab', 'ba'] as const)
    test.describe(`${adapter} ${order}, by keyboard`, () => {
      const name = `${adapter} ${order} by keyboard:`
      test.beforeEach(async ({ page }) => {
        await page.goto(`${url}&order=${order}`)
        await expect(outside(page, 'Open A')).toBeVisible()
        if (adapter === 'svelte') await page.evaluate(() => customElements.whenDefined('ispa-dialog').then(() => undefined))
        await page.addStyleTag({ content: 'main { min-height: 3000px }' })
      })
      async function openBoth(page: Page, key: 'Enter' | 'Space' = 'Enter') {
        await pressKey(page, outside(page, 'Open A'), key)
        await expect(modal(page, 'A')).toBeVisible()
        await pressKey(page, inside(page, 'A', 'Open B'), key)
        await expect(modal(page, 'B')).toBeVisible()
        await settle(page)
        expect(await place(page)).toBe('B Reason')
      }

      for (const key of ['Enter', 'Space'] as const)
        test(`${name} opened with ${key}, Escape gives the focus back to the button in A, then to the button of the page`, async ({ page }) => {
          await openBoth(page, key)
          await page.keyboard.press('Escape')
          await expect(modal(page, 'B')).toBeHidden()
          await settle(page)
          await expect(modal(page, 'A')).toBeVisible()
          await expect(inside(page, 'A', 'Open B')).toBeFocused()
          await page.keyboard.press('Escape')
          await expect(modal(page, 'A')).toBeHidden()
          await settle(page)
          await expect(outside(page, 'Open A')).toBeFocused()
          await expectPageFree(page)
        })

      test(`${name} Cancel gives the focus back to the button in A, then to the button of the page`, async ({ page }) => {
        await openBoth(page)
        await pressKey(page, inside(page, 'B', 'Cancel'))
        await expect(modal(page, 'B')).toBeHidden()
        await settle(page)
        await expect(inside(page, 'A', 'Open B')).toBeFocused()
        await pressKey(page, inside(page, 'A', 'Cancel'))
        await expect(modal(page, 'A')).toBeHidden()
        await settle(page)
        await expect(outside(page, 'Open A')).toBeFocused()
        await expectPageFree(page)
      })

      test(`${name} both closed in one update, or both taken off the page, give the focus back to the button of the page`, async ({ page }) => {
        await openBoth(page)
        await run(page, 'closeBoth')
        await expect(modal(page, 'A')).toBeHidden()
        await expect(modal(page, 'B')).toBeHidden()
        await settle(page)
        await expect(outside(page, 'Open A')).toBeFocused()
        await openBoth(page)
        await run(page, 'unmount')
        await expect(page.getByRole('dialog')).toHaveCount(0)
        await settle(page)
        await expect(outside(page, 'Open A')).toBeFocused()
        await expectPageFree(page)
      })

      test(`${name} A closed under B leaves the focus in B, and B then gives it back to the button of the page`, async ({ page }) => {
        await openBoth(page)
        await run(page, 'setA', false)
        await expect(modal(page, 'A')).toBeHidden()
        await settle(page)
        expect(await place(page)).toBe('B Reason')
        await page.keyboard.press('Escape')
        await expect(modal(page, 'B')).toBeHidden()
        await settle(page)
        await expect(outside(page, 'Open A')).toBeFocused()
        await expectPageFree(page)
      })

      test(`${name} an OK that is answered gives the focus back to the button in A`, async ({ page }) => {
        await openBoth(page)
        await pressKey(page, inside(page, 'B', 'OK'))
        await expect(page.locator('output')).toHaveText('1')
        await run(page, 'answerOk')
        await expect(modal(page, 'B')).toBeHidden()
        await settle(page)
        await expect(inside(page, 'A', 'Open B')).toBeFocused()
      })

      test(`${name} Tab and Shift+Tab never reach a control of the page under the modals`, async ({ page }) => {
        await openBoth(page)
        for (const key of ['Tab', 'Shift+Tab'])
          for (let i = 0; i < 14; i++) {
            await page.keyboard.press(key)
            expect(await place(page), `after ${key}`).not.toMatch(/^page /)
          }
      })

      // The harm behind "never leaves the modal on top for A": a person at the keyboard answers the modal that lies under the one they see.
      test(`${name} the OK of A cannot be pressed while B is over it`, async ({ page }) => {
        await openBoth(page)
        for (let i = 0; i < 14; i++) {
          await page.keyboard.press('Shift+Tab')
          if ((await place(page)) !== 'A OK') continue
          await page.keyboard.press('Enter')
          break
        }
        await settle(page)
        // Not `toBeVisible`: a dialog that has closed is still visible while it fades out.
        expect(await modal(page, 'B').evaluate((el: HTMLDialogElement) => el.open), 'B is open').toBe(true)
        expect(await page.locator('dialog[open]').count(), 'A was answered under B').toBe(2)
      })

      test(`${adapter} ${order} by mouse: the focus goes back to what had it as the modal opened, in every browser`, async ({ page }) => {
        // What the browser made of the press: the button has the focus here, or the body does.
        await page.evaluate(() => window.addEventListener('click', () => Object.assign(window, { had: document.activeElement }), { capture: true, once: true }))
        await outside(page, 'Open A').click()
        await expect(modal(page, 'A')).toBeVisible()
        await settle(page)
        expect(await place(page)).toBe('A Name')
        await page.keyboard.press('Escape')
        await expect(modal(page, 'A')).toBeHidden()
        await settle(page)
        expect(await page.evaluate(() => document.activeElement === (window as unknown as { had: Element }).had), await place(page)).toBe(true)
        await expectPageFree(page)
      })
    })
