import { expect, test, type Locator, type Page } from '@playwright/test'

// Where the focus goes when a dialog closes and the control that opened it is gone (a menu item, a button in a panel) or cannot take the
// focus yet (its area is loading), and that a switch that saves keeps it. Only a real browser refuses the focus there. The pages are apps/docs/src/behaviour/focus-return* and
// packages/astro/test/behaviour/src/pages/focus-return.astro. It runs with `gate:stacked-modal`.

const pages: Record<string, string> = {
  vue: '/behaviour.html?page=vue-focus-return',
  react: '/behaviour.html?page=react-focus-return',
  svelte: '/behaviour.html?page=svelte-focus-return',
  html: '/behaviour.html?page=html-focus-return',
  blade: '/blade/behaviour/focus-return.html?page=blade',
  astro: '/astro-behaviour/focus-return.html?page=astro',
}
/** The adapters with a dropdown, a menu and a confirm that a script calls. */
const MENUS = ['vue', 'blade']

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
const dialog = (page: Page, name: string) => page.getByRole('dialog', { name, exact: true })
/** Everything that was on its way (a render, the `close` event, a frame) has arrived. */
const settle = (page: Page) => page.waitForTimeout(150)
const load = (page: Page, on: boolean) => page.evaluate((on) => (window as unknown as { load: (on: boolean) => void }).load(on), on)
/** Where the focus is, in words that a failure can show. */
const focused = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement
    if (!el || el === document.body) return 'nothing'
    return el.closest('[aria-label="Area"]') ? 'in the area' : el.outerHTML.slice(0, 80)
  })

async function open(page: Page, adapter: string, how = 'spin') {
  await page.goto(`${pages[adapter]}&how=${how}`)
  await expect(button(page, 'Inside')).toBeVisible()
  if (adapter === 'svelte') await page.evaluate(() => customElements.whenDefined('ispa-dialog').then(() => undefined))
}
async function closeDialog(page: Page, by: 'Escape' | 'OK' = 'Escape') {
  await expect(dialog(page, 'Dialog')).toBeVisible()
  await settle(page)
  if (by === 'Escape') await page.keyboard.press('Escape')
  else await dialog(page, 'Dialog').getByRole('button', { name: 'OK', exact: true }).click()
  await expect(dialog(page, 'Dialog')).toBeHidden()
  await settle(page)
}
/** Press OK of "Save": the dialog closes and the area starts to load, in one update. */
async function save(page: Page) {
  await expect(dialog(page, 'Save')).toBeVisible()
  await dialog(page, 'Save').getByRole('button', { name: 'OK', exact: true }).click()
  await expect(dialog(page, 'Save')).toBeHidden()
  await settle(page)
}

for (const adapter of Object.keys(pages)) {
  test.describe(`${adapter}: the dialog was opened from a panel that is closed`, () => {
    test.beforeEach(({ page }) => open(page, adapter))

    if (MENUS.includes(adapter)) {
      for (const by of ['mouse', 'keyboard'] as const)
        test(`${adapter} menu item by ${by}: the focus goes back to the button of the menu`, async ({ page }) => {
          const item = page.getByRole('menuitem', { name: 'Open dialog' })
          if (by === 'mouse') {
            await button(page, 'Menu').click()
            await item.click()
          } else {
            await button(page, 'Menu').focus()
            await page.keyboard.press('Enter')
            await expect(item).toBeFocused()
            await page.keyboard.press('Enter')
          }
          await closeDialog(page)
          await expect(button(page, 'Menu')).toBeFocused()
          await expect(item).toBeHidden()
        })

      test(`${adapter} menu item that asks with a confirm: the focus goes back to the button of the menu`, async ({ page }) => {
        await button(page, 'Menu').click()
        await page.getByRole('menuitem', { name: 'Ask' }).click()
        const question = page.locator('dialog:modal', { hasText: 'Sure?' })
        await expect(question).toBeVisible()
        await settle(page)
        await question.getByRole('button', { name: 'Cancel', exact: true }).click()
        await expect(question).toHaveCount(0)
        await settle(page)
        await expect(button(page, 'Menu')).toBeFocused()
      })

      test(`${adapter} menu of a right click: the focus goes back to the control that was clicked`, async ({ page }) => {
        await button(page, 'Context').click({ button: 'right' })
        await page.getByRole('menuitem', { name: 'Open dialog' }).click()
        await closeDialog(page)
        await expect(button(page, 'Context')).toBeFocused()
      })
    }

    test(`${adapter} button in a popover that closes: the focus goes back to the button of the popover`, async ({ page }) => {
      await button(page, 'Panel').click()
      await button(page, 'Close and open').click()
      await closeDialog(page)
      await expect(button(page, 'Panel')).toBeFocused()
    })

    test(`${adapter} button in a popover that nobody closes: the focus is back there, or on the button of the popover`, async ({ page }) => {
      await button(page, 'Panel').click()
      const inside = button(page, 'Open over it')
      await inside.click()
      await closeDialog(page, 'OK')
      // The browser closes a native popover under a dialog, and a press in the dialog is one outside the others.
      await expect((await inside.isVisible()) ? inside : button(page, 'Panel')).toBeFocused()
    })

    test(`${adapter} OK of a popconfirm: the focus goes back to the button that asked`, async ({ page }) => {
      await button(page, 'Question').click()
      await page.getByRole('dialog', { name: 'Really?' }).getByRole('button', { name: 'OK', exact: true }).click()
      await closeDialog(page)
      await expect(button(page, 'Question')).toBeFocused()
    })
  })

  test.describe(`${adapter}: the dialog closes as the area of its button starts to load`, () => {
    for (const how of ['spin', 'disabled'] as const) {
      test(`${adapter} ${how}: the focus waits in the area, and is on the button when it is back`, async ({ page }) => {
        await open(page, adapter, how)
        await button(page, 'Inside').click()
        await save(page)
        expect(await focused(page)).toBe('in the area')
        await load(page, false)
        await expect(button(page, 'Inside')).toBeFocused()
        // Nothing is left of the place where it waited.
        expect(await page.locator('main [tabindex="-1"]:not([popover]):not([role="menu"]):not([role="menuitem"]):not([role="dialog"])').count()).toBe(0)
      })

      test(`${adapter} ${how}: a person who has moved on keeps the focus`, async ({ page }) => {
        await open(page, adapter, how)
        await button(page, 'Inside').click()
        await save(page)
        await button(page, 'Elsewhere').focus()
        await load(page, false)
        await settle(page)
        await expect(button(page, 'Elsewhere')).toBeFocused()
      })
    }

    test(`${adapter} removed: the focus stays in the area, and Tab goes on from there`, async ({ page }) => {
      await open(page, adapter, 'removed')
      await button(page, 'Inside').click()
      await save(page)
      expect(await focused(page)).toBe('in the area')
      await load(page, false)
      await settle(page)
      expect(await focused(page)).toBe('in the area')
      await page.keyboard.press('Tab')
      await expect(button(page, 'Inside')).toBeFocused()
    })

    if (MENUS.includes(adapter))
      test(`${adapter} opened from a menu in the area: the focus waits, and is on the button of the menu when it is back`, async ({ page }) => {
        await open(page, adapter)
        await button(page, 'Row menu').click()
        await page.getByRole('menuitem', { name: 'Save row' }).click()
        await save(page)
        expect(await focused(page)).toBe('in the area')
        await load(page, false)
        await expect(button(page, 'Row menu')).toBeFocused()
      })
  })
}

/** What the form with the switch would send. */
const sent = (page: Page, name: string) => page.evaluate((name) => new FormData(document.querySelector('[role=switch]')!.closest('form')!).getAll(name), name)
/** Whether a button that has the focus keeps it when it is pressed with the mouse: WebKit takes it away, as Safari on macOS does. Asked with a plain button. */
async function pressKeepsFocus(page: Page) {
  await page.evaluate(() => {
    const plain = Object.assign(document.createElement('button'), { type: 'button', id: 'plain', textContent: 'Plain' })
    plain.style.cssText = 'position: fixed; right: 0; bottom: 0'
    document.body.append(plain)
    plain.focus()
  })
  const box = (await page.locator('#plain').boundingBox())!
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  return page.evaluate(() => {
    const plain = document.querySelector('#plain')!
    const kept = document.activeElement === plain
    plain.remove()
    return kept
  })
}
/** Everything a person can press on a switch, and a reset of its form. Its state and what it sends stay, and it does with the focus what a button does. */
async function pressAll(page: Page, title: string, name: string) {
  const control = page.getByRole('switch', { name: title })
  const [state, value] = [await control.getAttribute('aria-checked'), await sent(page, name)]
  for (const key of ['Space', 'Enter']) {
    await page.keyboard.press(key)
    await expect(control).toBeFocused()
  }
  const keeps = await pressKeepsFocus(page)
  // `click()` of Playwright waits for a control that is `aria-disabled`.
  for (const target of [control, page.locator('label', { hasText: title === 'Notify' ? 'Text' : 'Rendered' })]) {
    await control.focus()
    const box = (await target.boundingBox())!
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    expect(await control.evaluate((el) => el === document.activeElement), 'as a plain button does').toBe(keeps)
  }
  await control.focus()
  await page.evaluate(() => document.querySelector('[role=switch]')!.closest('form')!.reset())
  await settle(page)
  expect(await control.getAttribute('aria-checked')).toBe(state)
  expect(await sent(page, name)).toEqual(value)
  await expect(control).toBeFocused()
}

// Plain HTML, Svelte and Astro have no loading switch.
for (const adapter of ['vue', 'react', 'blade'])
  test(`${adapter} a switch that is loading keeps the focus, says that it is busy and does not toggle`, async ({ page }) => {
    await open(page, adapter)
    const control = page.getByRole('switch', { name: 'Notify' })
    const busy = (on: boolean) => page.evaluate((on) => (window as unknown as { busy: (on: boolean) => void }).busy(on), on)
    await control.focus()
    await page.keyboard.press('Space')
    await expect(control).toHaveAttribute('aria-checked', 'true')
    await expect(control).toHaveAttribute('aria-busy', 'true')
    await settle(page)
    await expect(control).toBeFocused()
    await expect(control).toHaveAttribute('aria-disabled', 'true')
    if (adapter !== 'vue') expect(await sent(page, 'notify')).toEqual([adapter === 'react' ? 'on' : '1'])
    await pressAll(page, 'Notify', 'notify')
    await busy(false)
    await settle(page)
    await expect(control).toBeFocused()
    await expect(control).not.toHaveAttribute('aria-disabled', 'true')
    await page.keyboard.press('Space')
    await expect(control).toHaveAttribute('aria-checked', 'false')
  })

test('blade a switch that the server rendered as loading takes the focus, sends its value and does not toggle', async ({ page }) => {
  await open(page, 'blade')
  const control = page.getByRole('switch', { name: 'Rendered' })
  await control.focus()
  await expect(control).toBeFocused()
  expect(await sent(page, 'rendered')).toEqual(['1'])
  await pressAll(page, 'Rendered', 'rendered')
})

// The tests above press with the mouse, and such a press does not give a button the focus in every browser (WebKit does not, as Safari on
// macOS): it even takes the focus away from a button that has it. Below, the keyboard presses what the focus has to come back to.
async function pressKey(page: Page, target: Locator) {
  await target.focus()
  await expect(target).toBeFocused()
  await page.keyboard.press('Enter')
}

for (const adapter of Object.keys(pages))
  test.describe(`${adapter}: opened with the keyboard`, () => {
    test(`${adapter} by keyboard: a button in a popover that closes gives the focus back to the button of the popover`, async ({ page }) => {
      await open(page, adapter)
      await pressKey(page, button(page, 'Panel'))
      await pressKey(page, button(page, 'Close and open'))
      await closeDialog(page)
      await expect(button(page, 'Panel')).toBeFocused()
    })

    test(`${adapter} by keyboard: a button in a popover that nobody closes has the focus again, or the button of the popover has it`, async ({ page }) => {
      await open(page, adapter)
      await pressKey(page, button(page, 'Panel'))
      const inside = button(page, 'Open over it')
      await pressKey(page, inside)
      await closeDialog(page)
      await expect((await inside.isVisible()) ? inside : button(page, 'Panel')).toBeFocused()
    })

    for (const how of ['spin', 'disabled'] as const)
      test(`${adapter} by keyboard, ${how}: the focus waits in the area, and is on the button when it is back`, async ({ page }) => {
        await open(page, adapter, how)
        await pressKey(page, button(page, 'Inside'))
        await save(page)
        expect(await focused(page)).toBe('in the area')
        await load(page, false)
        await expect(button(page, 'Inside')).toBeFocused()
      })

    test(`${adapter} by keyboard, removed: the focus stays in the area, and Tab goes on from there`, async ({ page }) => {
      await open(page, adapter, 'removed')
      await pressKey(page, button(page, 'Inside'))
      await save(page)
      expect(await focused(page)).toBe('in the area')
      await load(page, false)
      await settle(page)
      expect(await focused(page)).toBe('in the area')
      await page.keyboard.press('Tab')
      await expect(button(page, 'Inside')).toBeFocused()
    })
  })

for (const [adapter, title] of [['vue', 'Notify'], ['react', 'Notify'], ['blade', 'Notify'], ['blade', 'Rendered']] as const)
  test(`${adapter} the loading switch "${title}" keeps the focus under the keyboard, and no press of any kind changes it`, async ({ page }) => {
    await open(page, adapter)
    const control = page.getByRole('switch', { name: title })
    await control.focus()
    // "Notify" starts to load by this press; the server rendered "Rendered" as loading.
    if (title === 'Notify') await page.keyboard.press('Space')
    await settle(page)
    await expect(control).toHaveAttribute('aria-disabled', 'true')
    const name = title.toLowerCase()
    const [state, value] = [await control.getAttribute('aria-checked'), await sent(page, name)]
    expect(state).toBe('true')
    const same = async (press: string) => {
      await settle(page)
      expect(await control.getAttribute('aria-checked'), press).toBe(state)
      expect(await sent(page, name), press).toEqual(value)
    }
    for (const key of ['Space', 'Enter']) {
      await page.keyboard.press(key)
      await same(key)
      await expect(control).toBeFocused()
    }
    // Where a press with the mouse leaves the focus is for the browser to say.
    for (const target of [control, page.locator('label', { hasText: title === 'Notify' ? 'Text' : 'Rendered' })]) {
      const box = (await target.boundingBox())!
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
      await same('mouse')
    }
    // It can take the focus again: it is not a disabled control.
    await control.focus()
    await expect(control).toBeFocused()
  })
